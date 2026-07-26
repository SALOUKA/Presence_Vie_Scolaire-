import { ChangeDetectionStrategy, Component, input } from '@angular/core';

export type IconName =
  | 'home'
  | 'dashboard'
  | 'students'
  | 'classes'
  | 'parents'
  | 'justifications'
  | 'exit'
  | 'reports'
  | 'settings'
  | 'logout'
  | 'check'
  | 'x'
  | 'clock'
  | 'wifi'
  | 'wifi-off'
  | 'search'
  | 'bell'
  | 'chevron-right'
  | 'chevron-down'
  | 'attachment'
  | 'plus'
  | 'calendar'
  | 'arrow-left'
  | 'menu'
  | 'school'
  | 'trash'
  | 'edit'
  | 'download'
  | 'filter'
  | 'mail'
  | 'phone'
  | 'shield'
  | 'key'
  | 'user'
  | 'lock'
  | 'send';

@Component({
  selector: 'app-icon',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <svg
      [attr.width]="size()"
      [attr.height]="size()"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="1.8"
      stroke-linecap="round"
      stroke-linejoin="round"
    >
      @switch (name()) {
        @case ('home') {
          <path d="M3 10.5 12 3l9 7.5V21a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" />
        }
        @case ('dashboard') {
          <rect x="3" y="3" width="8" height="8" rx="1.5" />
          <rect x="13" y="3" width="8" height="8" rx="1.5" />
          <rect x="3" y="13" width="8" height="8" rx="1.5" />
          <rect x="13" y="13" width="8" height="8" rx="1.5" />
        }
        @case ('students') {
          <circle cx="9" cy="8" r="3" />
          <path d="M3.5 20a5.5 5.5 0 0 1 11 0" />
          <circle cx="17.5" cy="9.5" r="2.3" />
          <path d="M15.8 13.6c2.6.5 4.3 2.1 4.3 4.4" />
        }
        @case ('classes') {
          <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5z" />
          <path d="M4 5.5v15" />
        }
        @case ('parents') {
          <path d="M8 21v-3.5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2V21" />
          <circle cx="12" cy="8" r="4" />
        }
        @case ('justifications') {
          <rect x="6" y="4" width="12" height="17" rx="2" />
          <path d="M9 4V3a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v1" />
          <path d="M9 12.5l2 2 4-4.5" />
        }
        @case ('exit') {
          <path d="M14 3H6a1 1 0 0 0-1 1v16a1 1 0 0 0 1 1h8" />
          <path d="M14 3l5 2v14l-5 2z" />
          <circle cx="11" cy="12" r="0.9" fill="currentColor" stroke="none" />
        }
        @case ('reports') {
          <path d="M4 19V10" />
          <path d="M10 19V5" />
          <path d="M16 19v-7" />
          <path d="M3 19h18" />
        }
        @case ('settings') {
          <circle cx="12" cy="12" r="3" />
          <path
            d="M19.4 13a7.97 7.97 0 0 0 0-2l2-1.5-2-3.5-2.4 1a8 8 0 0 0-1.7-1L15 3h-6l-.3 2.5a8 8 0 0 0-1.7 1l-2.4-1-2 3.5L4.6 11a7.97 7.97 0 0 0 0 2l-2 1.5 2 3.5 2.4-1a8 8 0 0 0 1.7 1L9 21h6l.3-2.5a8 8 0 0 0 1.7-1l2.4 1 2-3.5z"
          />
        }
        @case ('logout') {
          <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
          <path d="M16 17l5-5-5-5" />
          <path d="M21 12H9" />
        }
        @case ('check') {
          <path d="M5 13l4 4L19 7" />
        }
        @case ('x') {
          <path d="M6 6l12 12M18 6 6 18" />
        }
        @case ('clock') {
          <circle cx="12" cy="12" r="9" />
          <path d="M12 7v5l3.5 2" />
        }
        @case ('wifi') {
          <path d="M2 8.5a16 16 0 0 1 20 0" />
          <path d="M5.5 12.5a11 11 0 0 1 13 0" />
          <path d="M9 16.5a6 6 0 0 1 6 0" />
          <circle cx="12" cy="20" r="1" fill="currentColor" stroke="none" />
        }
        @case ('wifi-off') {
          <path d="M2 2l20 20" />
          <path d="M5.5 12.5a11 11 0 0 1 4-2.3" />
          <path d="M14.5 10.2a11 11 0 0 1 3.9 2.3" />
          <path d="M9 16.5a6 6 0 0 1 6 0" />
          <circle cx="12" cy="20" r="1" fill="currentColor" stroke="none" />
        }
        @case ('search') {
          <circle cx="11" cy="11" r="7" />
          <path d="M21 21l-4.3-4.3" />
        }
        @case ('bell') {
          <path d="M6 8a6 6 0 0 1 12 0c0 5 2 6 2 6H4s2-1 2-6" />
          <path d="M10 20a2 2 0 0 0 4 0" />
        }
        @case ('chevron-right') {
          <path d="M9 6l6 6-6 6" />
        }
        @case ('chevron-down') {
          <path d="M6 9l6 6 6-6" />
        }
        @case ('attachment') {
          <path d="M8 12.5 15 5.5a3 3 0 1 1 4 4l-8.5 8.5a5 5 0 1 1-7-7l7.5-7.5" />
        }
        @case ('plus') {
          <path d="M12 5v14M5 12h14" />
        }
        @case ('calendar') {
          <rect x="3" y="5" width="18" height="16" rx="2" />
          <path d="M3 10h18M8 3v4M16 3v4" />
        }
        @case ('arrow-left') {
          <path d="M19 12H5M11 6l-6 6 6 6" />
        }
        @case ('menu') {
          <path d="M4 6h16M4 12h16M4 18h16" />
        }
        @case ('school') {
          <path d="M4 21V5a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v16" />
          <path d="M12 9h7a1 1 0 0 1 1 1v11" />
          <path d="M7 8h1M7 12h1M7 16h1M16 13h1M16 17h1" />
        }
        @case ('trash') {
          <path d="M4 7h16M9 7V4h6v3M6 7l1 13a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-13" />
        }
        @case ('edit') {
          <path d="M15.5 4.5l4 4L7 21H3v-4z" />
        }
        @case ('download') {
          <path d="M12 3v12m0 0 4-4m-4 4-4-4" />
          <path d="M4 21h16" />
        }
        @case ('filter') {
          <path d="M4 5h16M7 12h10M10 19h4" />
        }
        @case ('mail') {
          <rect x="3" y="5" width="18" height="14" rx="2" />
          <path d="m3 6 9 7 9-7" />
        }
        @case ('phone') {
          <path
            d="M7 3.5 9.5 6a1.5 1.5 0 0 1-.2 2l-1.3 1.3a13 13 0 0 0 5.7 5.7L15 13.7a1.5 1.5 0 0 1 2-.2l2.5 2.5a1.5 1.5 0 0 1 .2 2c-.8 1-2 2-3.4 2-5.2 0-11-5.8-11-11 0-1.4 1-2.6 2-3.4a1.5 1.5 0 0 1 1.7 .2z"
          />
        }
        @case ('shield') {
          <path d="M12 3l7 3v6c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6z" />
          <path d="M9 12l2 2 4-4.5" />
        }
        @case ('key') {
          <circle cx="8" cy="15" r="4" />
          <path d="M11 12 19.5 3.5" />
          <path d="M16.5 6.5 19 9" />
          <path d="M14 9 16 11" />
        }
        @case ('user') {
          <circle cx="12" cy="8" r="4" />
          <path d="M4 20c0-3.5 3.5-6 8-6s8 2.5 8 6" />
        }
        @case ('lock') {
          <rect x="5" y="10.5" width="14" height="10" rx="2" />
          <path d="M8 10.5V7a4 4 0 0 1 8 0v3.5" />
        }
        @case ('send') {
          <path d="M21 3 11 13" />
          <path d="M21 3 14.5 21l-3.5-8-8-3.5z" />
        }
      }
    </svg>
  `,
})
export class Icon {
  readonly name = input.required<IconName>();
  readonly size = input<number>(20);
}
