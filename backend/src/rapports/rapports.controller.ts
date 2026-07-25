import { Controller, Get, Query, Res } from '@nestjs/common';
import type { Response } from 'express';
import PDFDocument from 'pdfkit';
import ExcelJS from 'exceljs';
import { Roles } from '../common/decorators/roles.decorator';
import { PrismaService } from '../prisma/prisma.service';

interface RapportData {
  tauxPresenceGlobal: number;
  totalAbsences: number;
  totalRetards: number;
  totalSorties: number;
  parClasse: Array<{ classeId: string; classeNom: string; taux: number }>;
}

@Controller('rapports')
export class RapportsController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  @Roles('admin', 'vie_scolaire')
  async get(@Query('jours') joursParam?: string) {
    return this.rapportData(joursParam ? parseInt(joursParam, 10) : 7);
  }

  @Get('export/pdf')
  @Roles('admin', 'vie_scolaire')
  async exportPdf(@Query('jours') joursParam: string | undefined, @Res() res: Response) {
    const jours = joursParam ? parseInt(joursParam, 10) : 7;
    const rapport = await this.rapportData(jours);

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="rapport-presence-${jours}j.pdf"`);

    const doc = new PDFDocument({ margin: 50 });
    doc.pipe(res);

    doc.fontSize(18).text('Présence & Vie Scolaire', { align: 'left' });
    doc.fontSize(12).fillColor('#666').text(`Rapport de présence — ${jours} derniers jours`);
    doc.moveDown(1.5);

    doc.fillColor('#000').fontSize(13).text('Indicateurs globaux');
    doc.moveDown(0.5);
    doc.fontSize(11);
    doc.text(`Taux de présence global : ${rapport.tauxPresenceGlobal}%`);
    doc.text(`Absences : ${rapport.totalAbsences}`);
    doc.text(`Retards : ${rapport.totalRetards}`);
    doc.text(`Sorties autorisées : ${rapport.totalSorties}`);
    doc.moveDown(1.5);

    doc.fontSize(13).text('Taux de présence par classe');
    doc.moveDown(0.5);
    doc.fontSize(11);
    for (const row of rapport.parClasse) {
      doc.text(`${row.classeNom} : ${row.taux}%`);
    }

    doc.end();
  }

  @Get('export/excel')
  @Roles('admin', 'vie_scolaire')
  async exportExcel(@Query('jours') joursParam: string | undefined, @Res() res: Response) {
    const jours = joursParam ? parseInt(joursParam, 10) : 7;
    const rapport = await this.rapportData(jours);

    const workbook = new ExcelJS.Workbook();
    workbook.creator = 'Présence & Vie Scolaire';

    const resume = workbook.addWorksheet('Résumé');
    resume.columns = [
      { header: 'Indicateur', key: 'indicateur', width: 30 },
      { header: 'Valeur', key: 'valeur', width: 15 },
    ];
    resume.addRows([
      { indicateur: 'Période (jours)', valeur: jours },
      { indicateur: 'Taux de présence global (%)', valeur: rapport.tauxPresenceGlobal },
      { indicateur: 'Absences', valeur: rapport.totalAbsences },
      { indicateur: 'Retards', valeur: rapport.totalRetards },
      { indicateur: 'Sorties autorisées', valeur: rapport.totalSorties },
    ]);
    resume.getRow(1).font = { bold: true };

    const parClasse = workbook.addWorksheet('Par classe');
    parClasse.columns = [
      { header: 'Classe', key: 'classe', width: 25 },
      { header: 'Taux de présence (%)', key: 'taux', width: 20 },
    ];
    parClasse.addRows(rapport.parClasse.map((r) => ({ classe: r.classeNom, taux: r.taux })));
    parClasse.getRow(1).font = { bold: true };

    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename="rapport-presence-${jours}j.xlsx"`);

    await workbook.xlsx.write(res);
    res.end();
  }

  private async rapportData(jours: number): Promise<RapportData> {
    const depuis = new Date();
    depuis.setDate(depuis.getDate() - jours);

    const [presences, classes] = await Promise.all([
      this.prisma.presences.findMany({ where: { date: { gte: depuis } } }),
      this.prisma.classes.findMany({ orderBy: { nom: 'asc' } }),
    ]);

    const total = presences.length;
    const present = presences.filter((p) => p.statut === 'present').length;
    const tauxPresenceGlobal = total ? Math.round((present / total) * 100) : 0;

    const parClasse = classes.map((c) => {
      const records = presences.filter((p) => p.classe_id === c.id);
      const presentCount = records.filter((p) => p.statut === 'present').length;
      return {
        classeId: c.id,
        classeNom: c.nom,
        taux: records.length ? Math.round((presentCount / records.length) * 100) : 0,
      };
    });
    parClasse.sort((a, b) => b.taux - a.taux);

    return {
      tauxPresenceGlobal,
      totalAbsences: presences.filter((p) => p.statut === 'absent').length,
      totalRetards: presences.filter((p) => p.statut === 'retard').length,
      totalSorties: presences.filter((p) => p.statut === 'sortie').length,
      parClasse,
    };
  }
}
