import { Component, input, output } from '@angular/core';
import { Button } from '../../shared/ui/button/button';
import { Member, ROLE_LABELS } from '../campaign.model';

@Component({
  imports: [Button],
  selector: 'app-member-list',
  styleUrl: './member-list.scss',
  templateUrl: './member-list.html',
})
export class MemberList {
  readonly members = input.required<Member[]>();
  readonly expellable = input(false);
  readonly busy = input(false);
  readonly expel = output<Member>();

  protected readonly roleLabels = ROLE_LABELS;

  protected initial(member: Member): string {
    return member.name.trim().charAt(0).toUpperCase() || '?';
  }
}