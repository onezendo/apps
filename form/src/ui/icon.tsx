import {icons, type IconName} from './icons.generated';
export type {IconName};
/** Official Lucide artwork: 24-unit grid, 2-unit stroke, current colour. Decorative; controls carry their own names. */
export const Icon = ({name, size = 20, class: c}: {name: IconName; size?: number; class?: string}) => (
  <svg class={'icon' + (c ? ' ' + c : '')} width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"
    aria-hidden="true" focusable="false" data-lucide={name} dangerouslySetInnerHTML={{__html: icons[name]}} />
);
