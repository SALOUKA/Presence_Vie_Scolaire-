import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { ApiService, EnfantDetailDto } from '../../core/services/api.service';
import { UPLOADS_BASE_URL } from '../../core/api-config';
import { Avatar } from '../../shared/ui/avatar/avatar';
import { Icon } from '../../shared/ui/icon/icon';
import { StatusBadge, StatusVariant } from '../../shared/ui/status-badge/status-badge';

@Component({
  selector: 'app-child-detail',
  imports: [RouterLink, Avatar, Icon, StatusBadge],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (child(); as c) {
      <a routerLink="/app" class="mb-5 inline-flex items-center gap-2 text-sm font-medium text-slate-500 hover:text-slate-700">
        <app-icon name="arrow-left" [size]="16" />
        Retour à mes enfants
      </a>

      <div class="grid gap-6 lg:grid-cols-3">
        <div class="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-1">
          <div class="flex flex-col items-center text-center">
            <app-avatar [name]="c.prenom + ' ' + c.nom" [seed]="c.couleurAvatarIndex" [size]="72" />
            <h2 class="mt-4 text-lg font-bold text-slate-900">{{ c.prenom }} {{ c.nom }}</h2>
            <p class="text-sm text-slate-500">{{ c.classeNom }} · {{ c.salle }}</p>
          </div>

          <dl class="mt-6 space-y-3 border-t border-slate-100 pt-4 text-sm">
            <div class="flex justify-between">
              <dt class="text-slate-500">Date de naissance</dt>
              <dd class="font-medium text-slate-800">{{ formatDate(c.dateNaissance) }}</dd>
            </div>
            <div class="flex justify-between">
              <dt class="text-slate-500">Enseignant principal</dt>
              <dd class="font-medium text-slate-800">{{ c.enseignantPrincipal }}</dd>
            </div>
            <div class="flex justify-between">
              <dt class="text-slate-500">Taux de présence</dt>
              <dd class="font-medium text-status-present">{{ c.tauxPresence }}%</dd>
            </div>
          </dl>
        </div>

        <div class="space-y-6 lg:col-span-2">
          <div class="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div class="flex items-center justify-between">
              <h3 class="text-sm font-semibold text-slate-900">Aujourd'hui</h3>
              <app-status-badge [variant]="c.statutDuJour ?? 'present'" />
            </div>

            @if (c.motifDuJour) {
              <p class="mt-3 rounded-xl bg-slate-50 px-3.5 py-2.5 text-sm text-slate-600">{{ c.motifDuJour }}</p>
            }

            @if (c.statutDuJour === 'absent') {
              @if (c.justificatifDuJour; as j) {
                <div class="mt-4 rounded-xl border border-slate-200 p-4">
                  <div class="flex items-center justify-between">
                    <p class="text-sm font-semibold text-slate-800">Justificatif transmis</p>
                    <app-status-badge [variant]="variantOf(j.statut)" />
                  </div>
                  <p class="mt-1.5 text-sm text-slate-500">{{ j.motif }}</p>
                  @if (j.pieceJointeNom) {
                    <a
                      [href]="fileUrl(j.pieceJointeUrl)"
                      target="_blank"
                      rel="noopener"
                      class="mt-2 inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-600 hover:border-brand-300 hover:bg-brand-50"
                    >
                      <app-icon name="attachment" [size]="13" />
                      {{ j.pieceJointeNom }}
                    </a>
                  }
                </div>
              } @else if (showJustifyForm()) {
                <div class="mt-4 rounded-xl border border-slate-200 p-4">
                  <label class="mb-1.5 block text-sm font-medium text-slate-700">Motif de l'absence</label>
                  <textarea
                    rows="3"
                    placeholder="Ex. enfant malade, rendez-vous médical…"
                    [value]="motifDraft()"
                    (input)="motifDraft.set($any($event.target).value)"
                    class="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-brand-400 focus:outline-none"
                  ></textarea>
                  <label class="mt-3 mb-1.5 block text-sm font-medium text-slate-700">Pièce jointe (optionnel)</label>
                  <label
                    class="flex cursor-pointer items-center gap-2 rounded-xl border border-dashed border-slate-300 px-3.5 py-2.5 text-sm text-slate-500 hover:border-brand-300 hover:bg-brand-50/40"
                  >
                    <app-icon name="attachment" [size]="15" />
                    {{ selectedFile()?.name ?? 'Certificat médical, courrier…' }}
                    <input type="file" class="hidden" accept="image/*,.pdf" (change)="onFileSelected($event)" />
                  </label>
                  <div class="mt-4 flex justify-end gap-2">
                    <button
                      type="button"
                      (click)="showJustifyForm.set(false)"
                      class="rounded-xl border border-slate-200 px-3.5 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-50"
                    >
                      Annuler
                    </button>
                    <button
                      type="button"
                      [disabled]="!motifDraft().trim() || saving()"
                      (click)="submitJustification(c.id)"
                      class="inline-flex items-center gap-1.5 rounded-xl bg-brand-600 px-3.5 py-2 text-sm font-semibold text-white transition-colors hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      <app-icon name="send" [size]="14" />
                      {{ saving() ? 'Envoi…' : 'Envoyer' }}
                    </button>
                  </div>
                </div>
              } @else {
                <button
                  type="button"
                  (click)="showJustifyForm.set(true)"
                  class="mt-4 inline-flex items-center gap-2 rounded-xl bg-brand-600 px-3.5 py-2 text-sm font-semibold text-white transition-colors hover:bg-brand-700"
                >
                  <app-icon name="justifications" [size]="15" />
                  Justifier cette absence
                </button>
              }
            }
          </div>

          <div class="rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div class="border-b border-slate-100 px-5 py-3.5">
              <h3 class="text-sm font-semibold text-slate-900">Historique de présence</h3>
            </div>
            <table class="w-full text-left text-sm">
              <thead class="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
                <tr>
                  <th class="px-5 py-2.5">Date</th>
                  <th class="px-5 py-2.5">Statut</th>
                  <th class="px-5 py-2.5">Motif</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-slate-100">
                @for (record of c.historique; track record.id; let i = $index) {
                  <tr class="stagger-item" [style.animation-delay.ms]="(i < 8 ? i : 8) * 25">
                    <td class="px-5 py-3 font-medium text-slate-700">{{ formatDate(record.date) }}</td>
                    <td class="px-5 py-3"><app-status-badge [variant]="record.statut" /></td>
                    <td class="px-5 py-3 text-slate-500">{{ record.motif ?? '—' }}</td>
                  </tr>
                } @empty {
                  <tr>
                    <td colspan="3" class="px-5 py-8 text-center text-slate-400">Aucun enregistrement.</td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        </div>
      </div>
    } @else {
      <p class="text-sm text-slate-500">Enfant introuvable.</p>
    }
  `,
})
export class ChildDetail {
  private readonly route = inject(ActivatedRoute);
  private readonly api = inject(ApiService);

  protected readonly showJustifyForm = signal(false);
  protected readonly motifDraft = signal('');
  protected readonly selectedFile = signal<File | null>(null);
  protected readonly saving = signal(false);
  protected readonly child = signal<EnfantDetailDto | null>(null);

  private readonly childId = this.route.snapshot.paramMap.get('id') ?? '';

  constructor() {
    this.reload();
  }

  private reload(): void {
    this.api.getEnfant(this.childId).subscribe((c) => this.child.set(c));
  }

  protected variantOf(statut: 'en_attente' | 'valide' | 'rejete'): StatusVariant {
    if (statut === 'valide') return 'validated';
    if (statut === 'rejete') return 'rejected';
    return 'pending';
  }

  protected fileUrl(path: string | null): string {
    return path ? `${UPLOADS_BASE_URL}${path}` : '#';
  }

  protected formatDate(iso: string): string {
    return new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(iso));
  }

  onFileSelected(event: Event): void {
    const file = (event.target as HTMLInputElement).files?.[0] ?? null;
    this.selectedFile.set(file);
  }

  async submitJustification(childId: string): Promise<void> {
    this.saving.set(true);
    try {
      await firstValueFrom(
        this.api.creerJustificatif({
          eleveId: childId,
          date: new Date().toISOString().slice(0, 10),
          motif: this.motifDraft(),
          pieceJointe: this.selectedFile() ?? undefined,
        }),
      );
      this.showJustifyForm.set(false);
      this.motifDraft.set('');
      this.selectedFile.set(null);
      this.reload();
    } finally {
      this.saving.set(false);
    }
  }
}
