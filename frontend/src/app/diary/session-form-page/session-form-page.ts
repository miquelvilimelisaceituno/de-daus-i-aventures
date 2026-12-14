import { Component, ElementRef, computed, inject, input, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { HttpErrorResponse } from '@angular/common/http';
import { AbstractControl, FormBuilder, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { CampaignContext } from '../../campaigns/campaign-context.service';
import { fromDateTimeLocal, toDateTimeLocal } from '../../shared/dates/date-time';
import { fieldError } from '../../shared/forms/field-error';
import { apiErrorMessage } from '../../shared/http/api-error';
import { Button } from '../../shared/ui/button/button';
import { Loading } from '../../shared/ui/loading/loading';
import { Card } from '../../shared/ui/card/card';
import { Field } from '../../shared/ui/field/field';
import { SessionData } from '../session.model';
import { SessionService } from '../session.service';
import { focusFirstInvalid } from '../../shared/forms/focus-first-invalid';

const TITLE_MAX = 120;
const SUMMARY_MAX = 5000;
const DEFAULT_START_TIME = '17:00';

const DEFAULT_DURATION_HOURS = 3;

export function addHours(dateTimeLocal: string, hours: number): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(dateTimeLocal);
  if (!match) return '';
  const [, y, m, d, h, min] = match.map(Number);
  const date = new Date(y, m - 1, d, h + hours, min);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function endsAfterStarts(group: AbstractControl): ValidationErrors | null {
  const { startsAt, endsAt } = group.value as { startsAt: string; endsAt: string };
  return startsAt && endsAt && endsAt <= startsAt ? { endsBeforeStarts: true } : null;
}

@Component({
  imports: [ReactiveFormsModule, RouterLink, Button, Card, Field, Loading],
  selector: 'app-session-form-page',
  styleUrl: './session-form-page.scss',
  templateUrl: './session-form-page.html',
})
export class SessionFormPage implements OnInit {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly context = inject(CampaignContext);
  private readonly sessionService = inject(SessionService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  readonly sessionId = input<string>();
  protected readonly editing = computed(() => !!this.sessionId());
  readonly data = input<string>();

  protected readonly summaryMax = SUMMARY_MAX;

  protected readonly form = inject(FormBuilder).nonNullable.group(
    {
      number: ['', [Validators.required, Validators.pattern(/^\s*[1-9]\d{0,3}\s*$/)]],
      title: ['', [Validators.required, Validators.pattern(/\S/), Validators.maxLength(TITLE_MAX)]],
      startsAt: ['', Validators.required],
      endsAt: [''],
      summary: ['', Validators.maxLength(SUMMARY_MAX)],
    },
    { validators: endsAfterStarts },
  );

  private proposedEnd = '';

  constructor() {
    this.form.controls.startsAt.valueChanges.pipe(takeUntilDestroyed()).subscribe((startsAt) => {
      const { endsAt } = this.form.controls;
      if (endsAt.value !== '' && endsAt.value !== this.proposedEnd) return;
      this.proposedEnd = addHours(startsAt, DEFAULT_DURATION_HOURS);
      endsAt.setValue(this.proposedEnd);
    });
  }

  protected readonly loading = signal(false);
  protected readonly loadError = signal<string | null>(null);
  protected readonly submitted = signal(false);
  protected readonly pending = signal(false);
  protected readonly formError = signal<string | null>(null);

  async ngOnInit(): Promise<void> {
    const id = this.sessionId();
    const campaignId = this.context.campaign()?.id;
    if (!campaignId) return;

    this.loading.set(true);
    try {
      if (id) {
        const session = await this.sessionService.get(campaignId, id);
        this.form.setValue({
          number: String(session.number),
          title: session.title,
          startsAt: toDateTimeLocal(session.startsAt),
          endsAt: session.endsAt ? toDateTimeLocal(session.endsAt) : '',
          summary: session.summary ?? '',
        });
      } else {
        const day = this.data();
        if (day && /^\d{4}-\d{2}-\d{2}$/.test(day)) {
          this.form.controls.startsAt.setValue(`${day}T${DEFAULT_START_TIME}`);
        }
        this.form.controls.number.setValue(String(await this.sessionService.nextNumber(campaignId)));
      }
    } catch (error) {
      if (id) {
        this.loadError.set(
          error instanceof HttpErrorResponse && error.status === 404
            ? 'Aquesta sessió no existeix.'
            : apiErrorMessage(error, 'No s’ha pogut carregar la sessió. Torna-ho a provar'),
        );
      }
    } finally {
      this.loading.set(false);
    }
  }

  protected numberError() {
    return fieldError(this.form.controls.number, this.submitted(), {
      required: 'El número és obligatori',
      pattern: 'Ha de ser un número d’1 a 9999',
    });
  }

  protected titleError() {
    return fieldError(this.form.controls.title, this.submitted(), {
      required: 'El títol és obligatori',
      pattern: 'El títol és obligatori',
      maxlength: `El títol pot tenir com a màxim ${TITLE_MAX} caràcters`,
    });
  }

  protected startsAtError() {
    return fieldError(this.form.controls.startsAt, this.submitted(), {
      required: 'La data i l’hora són obligatòries',
    });
  }

  protected endsAtError() {
    const { endsAt } = this.form.controls;
    if (!this.form.hasError('endsBeforeStarts') || !(endsAt.touched || this.submitted())) return null;
    return 'L’hora de fi ha de ser posterior a la d’inici';
  }

  protected summaryError() {
    return fieldError(this.form.controls.summary, this.submitted(), {
      maxlength: `El resum pot tenir com a màxim ${SUMMARY_MAX} caràcters`,
    });
  }

  protected async submit(): Promise<void> {
    this.submitted.set(true);
    this.formError.set(null);
    const campaignId = this.context.campaign()?.id;
    if (this.form.invalid) focusFirstInvalid(this.host.nativeElement);
    if (!campaignId || this.form.invalid || this.pending()) return;

    const value = this.form.getRawValue();
    const data: SessionData = {
      number: Number(value.number),
      title: value.title.trim(),
      startsAt: fromDateTimeLocal(value.startsAt),
      endsAt: value.endsAt ? fromDateTimeLocal(value.endsAt) : null,
      summary: value.summary.trim() || null,
    };

    this.pending.set(true);
    try {
      const id = this.sessionId();
      if (id) {
        await this.sessionService.update(campaignId, id, data);
        await this.router.navigate(['..'], { relativeTo: this.route });
      } else {
        const created = await this.sessionService.create(campaignId, data);
        await this.router.navigate(['..', created.id], { relativeTo: this.route });
      }
    } catch (error) {
      this.formError.set(apiErrorMessage(error, 'No s’ha pogut desar la sessió. Torna-ho a provar'));
    } finally {
      this.pending.set(false);
    }
  }
}
