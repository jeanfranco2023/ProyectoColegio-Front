import { CommonModule } from '@angular/common';
import {
  Component,
  ElementRef,
  EventEmitter,
  HostListener,
  Input,
  Output,
  ViewChild,
  forwardRef,
  signal
} from '@angular/core';
import { ControlValueAccessor, FormsModule, NG_VALUE_ACCESSOR } from '@angular/forms';

export interface UiSelectOption<T = unknown> {
  value: T;
  label: string;
  subtitle?: string;
  disabled?: boolean;
}

@Component({
  selector: 'app-ui-select',
  standalone: true,
  imports: [CommonModule, FormsModule],
  host: { class: 'block w-full min-w-0 font-sans relative' },
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => UiSelectComponent),
      multi: true
    }
  ],
  template: `
    <div class="relative w-full min-w-0">
      <button
        #triggerBtn
        type="button"
        [id]="id || null"
        role="combobox"
        [attr.aria-label]="ariaLabel || placeholder"
        [attr.aria-expanded]="open()"
        [attr.aria-haspopup]="'listbox'"
        [disabled]="disabled || null"
        (click)="toggleDropdown($event)"
        (keydown)="onTriggerKeydown($event)"
        class="group flex w-full min-w-0 items-center justify-between gap-2.5 rounded-xl border px-3.5 text-left transition-all duration-150 focus-visible:outline-none"
        [class]="triggerClasses()"
      >
        <span
          class="min-w-0 flex-1 truncate leading-snug"
          [class]="selectedOption() ? 'text-slate-800 font-medium' : 'text-slate-400 font-normal'"
        >
          {{ selectedOption()?.label || placeholder }}
        </span>
        <span
          class="grid size-6 shrink-0 place-items-center rounded-lg border transition-all duration-150"
          [class]="
            disabled
              ? 'border-slate-200 bg-slate-100 text-slate-400'
              : open()
                ? 'border-blue-200 bg-blue-50 text-blue-700'
                : 'border-slate-200/80 bg-slate-50/80 text-slate-500 group-hover:border-blue-200 group-hover:bg-blue-50/70 group-hover:text-blue-700'
          "
          aria-hidden="true"
        >
          <svg
            class="size-3.5 transition-transform duration-150"
            [class.rotate-180]="open()"
            viewBox="0 0 20 20"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
          >
            <path d="m5 8 5 5 5-5" stroke-linecap="round" stroke-linejoin="round" />
          </svg>
        </span>
      </button>

      @if (open()) {
        <div
          #dropdownPanel
          role="listbox"
          [attr.aria-label]="ariaLabel || placeholder"
          class="fixed z-[9999] overflow-hidden rounded-xl border border-slate-200/95 bg-white shadow-[0_16px_38px_-8px_rgba(15,23,42,0.18),0_4px_14px_-2px_rgba(15,23,42,0.08)] ring-1 ring-slate-900/[0.04]"
          [style.top.px]="panelTop()"
          [style.left.px]="panelLeft()"
          [style.width.px]="panelWidth()"
          (click)="$event.stopPropagation()"
        >
          @if (showSearch()) {
            <div class="border-b border-slate-100 bg-slate-50/70 p-2">
              <div class="relative flex items-center">
                <svg
                  class="pointer-events-none absolute left-2.5 size-3.5 text-slate-400"
                  viewBox="0 0 20 20"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="1.8"
                  aria-hidden="true"
                >
                  <circle cx="9" cy="9" r="5.5" />
                  <path d="m13.5 13.5 3 3" stroke-linecap="round" />
                </svg>
                <input
                  #searchInput
                  type="text"
                  [ngModel]="searchText()"
                  (ngModelChange)="onSearchChange($event)"
                  (keydown)="onSearchKeydown($event)"
                  placeholder="Filtrar..."
                  class="w-full min-h-[34px] rounded-lg border border-slate-200 bg-white pl-8 pr-2.5 text-sm text-slate-800 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none"
                />
              </div>
            </div>
          }

          <div
            class="overflow-y-auto overscroll-contain py-1.5"
            [style.max-height.px]="panelMaxHeight()"
          >
            @for (opt of filteredOptions(); track $index; let idx = $index) {
              <button
                type="button"
                role="option"
                [attr.aria-selected]="isSelected(opt)"
                [disabled]="opt.disabled || null"
                (click)="selectOption(opt)"
                (mouseenter)="highlightedIndex.set(idx)"
                class="flex w-full items-center justify-between gap-2 px-3.5 py-2.5 text-left text-sm transition-colors"
                [class]="optionClasses(opt, idx)"
              >
                <span class="min-w-0 flex-1">
                  <span class="block truncate leading-snug">{{ opt.label }}</span>
                  @if (opt.subtitle) {
                    <span class="mt-0.5 block truncate text-xs font-normal text-slate-500">
                      {{ opt.subtitle }}
                    </span>
                  }
                </span>
                @if (isSelected(opt)) {
                  <svg
                    class="size-4 shrink-0 text-blue-600"
                    viewBox="0 0 20 20"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="2.2"
                    aria-hidden="true"
                  >
                    <path d="m5 10.5 3.5 3.5 6.5-7" stroke-linecap="round" stroke-linejoin="round" />
                  </svg>
                }
              </button>
            } @empty {
              <div class="px-3.5 py-3 text-center text-xs font-medium text-slate-400">
                {{ emptyText }}
              </div>
            }
          </div>
        </div>
      }
    </div>
  `
})
export class UiSelectComponent<T = unknown> implements ControlValueAccessor {
  @Input() id = '';
  @Input() ariaLabel = '';
  @Input() placeholder = 'Seleccionar...';
  @Input() emptyText = 'Sin opciones disponibles';
  @Input() options: ReadonlyArray<UiSelectOption<T>> = [];
  @Input() disabled = false;
  @Input() searchable: boolean | null = null;
  @Input() size: 'sm' | 'md' = 'md';
  @Input() set value(val: T | undefined) {
    this.internalValue.set(val);
  }
  get value(): T | undefined {
    return this.internalValue();
  }
  @Output() valueChange = new EventEmitter<T>();

  @ViewChild('triggerBtn') private triggerBtn?: ElementRef<HTMLButtonElement>;
  @ViewChild('dropdownPanel') private dropdownPanel?: ElementRef<HTMLDivElement>;
  @ViewChild('searchInput') private searchInput?: ElementRef<HTMLInputElement>;

  readonly internalValue = signal<T | undefined>(undefined);
  readonly open = signal(false);
  readonly searchText = signal('');
  readonly highlightedIndex = signal(0);
  readonly panelTop = signal(0);
  readonly panelLeft = signal(0);
  readonly panelWidth = signal(220);
  readonly panelMaxHeight = signal(250);

  private onChange: (val: T) => void = () => {};
  private onTouched: () => void = () => {};

  constructor(private readonly hostRef: ElementRef<HTMLElement>) {}

  writeValue(val: T): void {
    this.internalValue.set(val);
  }

  registerOnChange(fn: (val: T) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(isDisabled: boolean): void {
    this.disabled = isDisabled;
    if (isDisabled && this.open()) {
      this.closeDropdown();
    }
  }

  selectedOption(): UiSelectOption<T> | undefined {
    const current = this.internalValue();
    return this.options.find((opt) => this.valuesEqual(opt.value, current));
  }

  showSearch(): boolean {
    if (this.searchable !== null) return this.searchable;
    return this.options.length > 9;
  }

  filteredOptions(): ReadonlyArray<UiSelectOption<T>> {
    const term = this.searchText().trim().toLowerCase();
    if (!term) return this.options;
    return this.options.filter(
      (o) =>
        o.label.toLowerCase().includes(term) ||
        (o.subtitle && o.subtitle.toLowerCase().includes(term))
    );
  }

  isSelected(opt: UiSelectOption<T>): boolean {
    return this.valuesEqual(opt.value, this.internalValue());
  }

  triggerClasses(): string {
    const h = this.size === 'sm' ? 'min-h-[40px] py-1.5 text-sm' : 'min-h-[44px] py-2 text-sm';
    if (this.disabled) {
      return `${h} border-slate-200 bg-slate-100/90 text-slate-400 cursor-not-allowed shadow-none`;
    }
    if (this.open()) {
      return `${h} border-blue-600 bg-white text-slate-800 ring-[3px] ring-blue-600/15 shadow-sm cursor-pointer`;
    }
    return `${h} border-slate-200/95 bg-gradient-to-b from-white to-slate-50/70 text-slate-800 shadow-[0_1px_2px_rgba(15,23,42,0.05)] hover:border-blue-400/80 hover:bg-white cursor-pointer`;
  }

  optionClasses(opt: UiSelectOption<T>, idx: number): string {
    if (opt.disabled) {
      return 'text-slate-300 cursor-not-allowed';
    }
    if (this.isSelected(opt)) {
      return 'bg-blue-50/95 text-blue-800 font-semibold cursor-pointer';
    }
    if (this.highlightedIndex() === idx) {
      return 'bg-slate-100/90 text-slate-900 font-medium cursor-pointer';
    }
    return 'text-slate-700 font-medium hover:bg-blue-50/75 hover:text-blue-900 cursor-pointer';
  }

  toggleDropdown(event: MouseEvent): void {
    event.stopPropagation();
    if (this.disabled) return;
    if (this.open()) {
      this.closeDropdown();
    } else {
      this.openDropdown();
    }
  }

  openDropdown(): void {
    if (this.disabled) return;
    this.searchText.set('');
    this.recomputePosition();
    this.open.set(true);
    const selIdx = this.options.findIndex((o) => this.isSelected(o));
    this.highlightedIndex.set(selIdx >= 0 ? selIdx : 0);
    if (this.showSearch()) {
      setTimeout(() => this.searchInput?.nativeElement?.focus(), 0);
    }
  }

  closeDropdown(): void {
    if (!this.open()) return;
    this.open.set(false);
    this.searchText.set('');
    this.onTouched();
  }

  selectOption(opt: UiSelectOption<T>): void {
    if (opt.disabled) return;
    this.internalValue.set(opt.value);
    this.onChange(opt.value);
    this.valueChange.emit(opt.value);
    this.closeDropdown();
    this.triggerBtn?.nativeElement?.focus();
  }

  onSearchChange(text: string): void {
    this.searchText.set(text);
    this.highlightedIndex.set(0);
  }

  onTriggerKeydown(event: KeyboardEvent): void {
    if (this.disabled) return;
    if (event.key === 'ArrowDown' || event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      if (!this.open()) {
        this.openDropdown();
      } else if (event.key === 'Enter') {
        const list = this.filteredOptions();
        const item = list[this.highlightedIndex()];
        if (item) this.selectOption(item);
      } else {
        this.moveHighlight(1);
      }
    } else if (event.key === 'ArrowUp' && this.open()) {
      event.preventDefault();
      this.moveHighlight(-1);
    } else if (event.key === 'Escape' && this.open()) {
      event.preventDefault();
      this.closeDropdown();
    }
  }

  onSearchKeydown(event: KeyboardEvent): void {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      this.moveHighlight(1);
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      this.moveHighlight(-1);
    } else if (event.key === 'Enter') {
      event.preventDefault();
      const item = this.filteredOptions()[this.highlightedIndex()];
      if (item) this.selectOption(item);
    } else if (event.key === 'Escape') {
      event.preventDefault();
      this.closeDropdown();
      this.triggerBtn?.nativeElement?.focus();
    }
  }

  private moveHighlight(delta: number): void {
    const list = this.filteredOptions();
    if (!list.length) return;
    const next = (this.highlightedIndex() + delta + list.length) % list.length;
    this.highlightedIndex.set(next);
  }

  private recomputePosition(): void {
    const btn = this.triggerBtn?.nativeElement;
    if (!btn) return;
    const rect = btn.getBoundingClientRect();
    const viewportW = window.innerWidth || 1280;
    const viewportH = window.innerHeight || 720;
    const width = Math.max(rect.width, 160);
    const left = Math.max(8, Math.min(rect.left, viewportW - width - 8));
    // Despliegue SIEMPRE hacia abajo
    const top = rect.bottom + 6;
    const spaceBelow = Math.max(120, viewportH - top - 12);
    this.panelTop.set(top);
    this.panelLeft.set(left);
    this.panelWidth.set(width);
    this.panelMaxHeight.set(Math.min(265, spaceBelow));
  }

  private valuesEqual(a: unknown, b: unknown): boolean {
    if (a === b) return true;
    if (a == null && b == null) return true;
    return false;
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent): void {
    if (!this.open()) return;
    const target = event.target as Node | null;
    if (target && !this.hostRef.nativeElement.contains(target)) {
      this.closeDropdown();
    }
  }

  @HostListener('window:resize')
  onWindowResize(): void {
    if (this.open()) {
      this.recomputePosition();
    }
  }

  @HostListener('window:scroll', ['$event'])
  onWindowScroll(event: Event): void {
    if (!this.open()) return;
    const target = event.target as Node | null;
    if (target && this.dropdownPanel?.nativeElement?.contains(target)) {
      return;
    }
    this.recomputePosition();
  }
}
