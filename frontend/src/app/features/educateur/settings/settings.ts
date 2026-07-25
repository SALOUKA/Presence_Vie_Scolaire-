import { ChangeDetectionStrategy, Component, effect, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { firstValueFrom } from 'rxjs';
import { AnneeScolaireDto, ApiService } from '../../../core/services/api.service';
import { UPLOADS_BASE_URL } from '../../../core/api-config';
import { PageHeader } from '../../../shared/ui/page-header/page-header';
import { Icon } from '../../../shared/ui/icon/icon';

@Component({
  selector: 'app-settings',
  imports: [PageHeader, Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-page-header title="Paramètres" subtitle="Établissement, années scolaires et sécurité" />

    @if (savedMessage()) {
      <div class="mb-5 flex items-center gap-2 rounded-xl bg-status-present/10 px-4 py-3 text-sm font-medium text-status-present">
        <app-icon name="check" [size]="16" />
        Modifications enregistrées.
      </div>
    }
    @if (errorMessage()) {
      <div class="mb-5 flex items-center gap-2 rounded-xl bg-status-absent/10 px-4 py-3 text-sm font-medium text-status-absent">
        {{ errorMessage() }}
      </div>
    }

    <div class="grid gap-6 lg:grid-cols-3">
      <div class="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-2">
        <h2 class="mb-5 text-sm font-semibold text-slate-900">Établissement</h2>

        <div class="mb-5 flex items-center gap-4">
          @if (logoUrl()) {
            <img [src]="logoUrl()" alt="Logo" class="h-16 w-16 rounded-2xl object-cover" />
          } @else {
            <div class="flex h-16 w-16 items-center justify-center rounded-2xl bg-brand-50 text-lg font-bold text-brand-600">
              {{ initiales() }}
            </div>
          }
          <label
            class="cursor-pointer rounded-xl border border-slate-200 px-3.5 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            {{ uploadingLogo() ? 'Envoi…' : 'Choisir un logo' }}
            <input type="file" class="hidden" accept="image/*" [disabled]="uploadingLogo()" (change)="onLogoSelected($event)" />
          </label>
        </div>

        <div class="space-y-4">
          <div>
            <label class="mb-1.5 block text-sm font-medium text-slate-700">Nom de l'établissement</label>
            <input
              type="text"
              [value]="nom()"
              (input)="nom.set($any($event.target).value)"
              class="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-brand-400 focus:outline-none"
            />
          </div>
          <div>
            <label class="mb-1.5 block text-sm font-medium text-slate-700">Adresse</label>
            <input
              type="text"
              [value]="adresse()"
              (input)="adresse.set($any($event.target).value)"
              class="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-brand-400 focus:outline-none"
            />
          </div>
          <div>
            <label class="mb-1.5 block text-sm font-medium text-slate-700">Niveaux</label>
            <p class="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-600">
              {{ (etablissement()?.niveaux ?? []).join(' – ') || '—' }}
            </p>
          </div>
        </div>

        <div class="mt-6 flex justify-end">
          <button
            type="button"
            (click)="save()"
            [disabled]="saving()"
            class="rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {{ saving() ? 'Enregistrement…' : 'Enregistrer' }}
          </button>
        </div>
      </div>

      <div class="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 class="mb-4 text-sm font-semibold text-slate-900">Sécurité</h2>
        <div class="flex items-center justify-between rounded-xl bg-slate-50 px-4 py-3">
          <div>
            <p class="text-sm font-medium text-slate-800">Authentification à deux facteurs</p>
            <p class="text-xs text-slate-500">Recommandée pour les comptes administrateurs</p>
          </div>
          <button
            type="button"
            (click)="twoFactor.set(!twoFactor())"
            class="relative h-6 w-11 shrink-0 rounded-full transition-colors"
            [class]="twoFactor() ? 'bg-brand-600' : 'bg-slate-300'"
          >
            <span
              class="absolute top-0.5 h-5 w-5 rounded-full bg-white transition-transform"
              [class]="twoFactor() ? 'translate-x-5' : 'translate-x-0.5'"
            ></span>
          </button>
        </div>
        <p class="mt-4 text-xs leading-relaxed text-slate-500">
          Conformité RGPD : durées de conservation définies, droit d'accès et de suppression des
          données, consentement des responsables légaux pour la création des comptes parents.
        </p>
      </div>
    </div>

    <div class="mt-6 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div class="flex items-center justify-between border-b border-slate-100 p-5">
        <h2 class="text-sm font-semibold text-slate-900">Années scolaires</h2>
        <button
          type="button"
          (click)="showAnneeForm.set(!showAnneeForm())"
          class="flex items-center gap-2 rounded-xl border border-slate-200 px-3.5 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
        >
          <app-icon name="plus" [size]="15" />
          Nouvelle année scolaire
        </button>
      </div>

      @if (showAnneeForm()) {
        <div class="border-b border-slate-100 p-5">
          <div class="grid gap-3 sm:grid-cols-4">
            <input
              type="text"
              placeholder="Libellé (ex. 2026-2027)"
              [value]="anneeLibelle()"
              (input)="anneeLibelle.set($any($event.target).value)"
              class="rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-brand-400 focus:outline-none sm:col-span-2"
            />
            <input
              type="date"
              [value]="anneeDebut()"
              (input)="anneeDebut.set($any($event.target).value)"
              class="rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-brand-400 focus:outline-none"
            />
            <input
              type="date"
              [value]="anneeFin()"
              (input)="anneeFin.set($any($event.target).value)"
              class="rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-brand-400 focus:outline-none"
            />
          </div>
          @if (anneeError()) {
            <p class="mt-2.5 text-sm text-status-absent">{{ anneeError() }}</p>
          }
          <div class="mt-3 flex justify-end">
            <button
              type="button"
              (click)="creerAnnee()"
              [disabled]="anneeSubmitting()"
              class="rounded-xl bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {{ anneeSubmitting() ? 'Création…' : 'Créer' }}
            </button>
          </div>
        </div>
      }

      <table class="w-full text-left text-sm">
        <thead class="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
          <tr>
            <th class="px-5 py-3">Libellé</th>
            <th class="px-5 py-3">Période</th>
            <th class="px-5 py-3">Statut</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-slate-100">
          @for (annee of annees(); track annee.id) {
            <tr class="hover:bg-slate-50">
              <td class="px-5 py-3 font-medium text-slate-800">{{ annee.libelle }}</td>
              <td class="px-5 py-3 text-slate-500">{{ formatDate(annee.dateDebut) }} – {{ formatDate(annee.dateFin) }}</td>
              <td class="px-5 py-3">
                @if (annee.estCourante) {
                  <span class="inline-flex items-center gap-1.5 rounded-full bg-status-present/10 px-2.5 py-1 text-xs font-semibold text-status-present">
                    Année courante
                  </span>
                } @else {
                  <button
                    type="button"
                    (click)="activerAnnee(annee.id)"
                    class="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                  >
                    Activer
                  </button>
                }
              </td>
            </tr>
          } @empty {
            <tr>
              <td colspan="3" class="px-5 py-8 text-center text-slate-400">Aucune année scolaire.</td>
            </tr>
          }
        </tbody>
      </table>
    </div>
  `,
})
export class Settings {
  private readonly api = inject(ApiService);

  protected readonly etablissement = toSignal(this.api.getEtablissement());
  protected readonly annees = signal<AnneeScolaireDto[]>([]);

  protected readonly nom = signal('');
  protected readonly adresse = signal('');
  protected readonly logoUrl = signal<string | null>(null);
  protected readonly uploadingLogo = signal(false);
  protected readonly twoFactor = signal(true);
  protected readonly saving = signal(false);
  protected readonly savedMessage = signal(false);
  protected readonly errorMessage = signal<string | null>(null);

  protected readonly showAnneeForm = signal(false);
  protected readonly anneeLibelle = signal('');
  protected readonly anneeDebut = signal('');
  protected readonly anneeFin = signal('');
  protected readonly anneeSubmitting = signal(false);
  protected readonly anneeError = signal<string | null>(null);

  constructor() {
    effect(() => {
      const e = this.etablissement();
      if (e) {
        this.nom.set(e.nom);
        this.adresse.set(e.adresse ?? '');
        this.logoUrl.set(e.logoUrl ? `${UPLOADS_BASE_URL}${e.logoUrl}` : null);
      }
    });
    this.reloadAnnees();
  }

  private reloadAnnees(): void {
    this.api.getAnneesScolaires().subscribe((rows) => this.annees.set(rows));
  }

  protected initiales(): string {
    return (this.nom() || 'Collège')
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0]?.toUpperCase())
      .join('');
  }

  protected formatDate(iso: string): string {
    return new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(iso));
  }

  async save(): Promise<void> {
    this.saving.set(true);
    this.errorMessage.set(null);
    try {
      await firstValueFrom(this.api.updateEtablissement({ nom: this.nom(), adresse: this.adresse() }));
      this.savedMessage.set(true);
      setTimeout(() => this.savedMessage.set(false), 2500);
    } catch {
      this.errorMessage.set("L'enregistrement a échoué (droits administrateur requis).");
    } finally {
      this.saving.set(false);
    }
  }

  async onLogoSelected(event: Event): Promise<void> {
    const file = (event.target as HTMLInputElement).files?.[0];
    if (!file) return;

    this.uploadingLogo.set(true);
    this.errorMessage.set(null);
    try {
      const res = await firstValueFrom(this.api.uploadLogo(file));
      this.logoUrl.set(`${UPLOADS_BASE_URL}${res.logoUrl}`);
    } catch {
      this.errorMessage.set("L'envoi du logo a échoué (droits administrateur requis).");
    } finally {
      this.uploadingLogo.set(false);
    }
  }

  async creerAnnee(): Promise<void> {
    if (!this.anneeLibelle().trim() || !this.anneeDebut() || !this.anneeFin()) {
      this.anneeError.set('Merci de renseigner le libellé et les deux dates.');
      return;
    }
    this.anneeSubmitting.set(true);
    this.anneeError.set(null);
    try {
      await firstValueFrom(
        this.api.creerAnneeScolaire({ libelle: this.anneeLibelle().trim(), dateDebut: this.anneeDebut(), dateFin: this.anneeFin() }),
      );
      this.anneeLibelle.set('');
      this.anneeDebut.set('');
      this.anneeFin.set('');
      this.showAnneeForm.set(false);
      this.reloadAnnees();
    } catch (err) {
      const message = (err as { error?: { message?: string } })?.error?.message;
      this.anneeError.set(Array.isArray(message) ? message[0] : message ?? 'Une erreur est survenue.');
    } finally {
      this.anneeSubmitting.set(false);
    }
  }

  async activerAnnee(id: string): Promise<void> {
    await firstValueFrom(this.api.activerAnneeScolaire(id));
    this.reloadAnnees();
  }
}
