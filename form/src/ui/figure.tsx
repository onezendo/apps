// Exercise pictures. A picture is shown only when it is the right movement; otherwise anatomical artwork or a plain mark.
import {useEffect, useState} from 'preact/hooks';
import {signal} from '@preact/signals';
import {catalog, entryIdFor, groupOf, muscleName, pictureFor, type Picture} from '../domain/library';
import {clean} from '../domain/format';
import {atlas, cellFor, fileFor} from './media';
import {Icon} from './icon';

type Ref = {title: string; exercise_template_id?: string};
const failed = signal<ReadonlySet<string>>(new Set());
const fail = (key: string) => { failed.value = new Set(failed.value).add(key); };
const artName = (a: string) => muscleName(a.replaceAll('-', '_'));

function Image({id, pose, alt, eager}: {id: string; pose: 'a' | 'b' | 'thumb'; alt: string; eager?: boolean}) {
  if (atlas) {
    const c = cellFor(id, pose);
    return c ? <span class="sprite" role="img" aria-label={alt} aria-hidden={alt ? undefined : true} data-media={`${id}:${pose}`} style={{backgroundImage: `url(${c.url})`, backgroundSize: `${c.cols * 100}% ${c.rows * 100}%`,
      backgroundPosition: `${c.cols > 1 ? 100 * c.x / (c.cols - 1) : 0}% ${c.rows > 1 ? 100 * c.y / (c.rows - 1) : 0}%`}} /> : null;
  }
  const src = fileFor(id, pose);
  return <img src={src} alt={alt} data-media={`${id}:${pose}`} width={pose === 'thumb' ? 144 : 480} height={pose === 'thumb' ? 144 : 480} loading={eager ? 'eager' : 'lazy'} decoding="async" draggable={false} onError={() => fail(src)} />;
}

/** Provider pictures need a connection, so they can be missing at any time without that being an error. */
function usable(p: Picture, pose: 'a' | 'b' | 'thumb'): Picture {
  if (p.kind === 'library' && !atlas && failed.value.has(fileFor(p.id, pose))) return {kind: 'none'};
  if (p.kind === 'provider' && (atlas || failed.value.has(p.url))) return p.art ? {kind: 'muscle', art: p.art} : {kind: 'none'};
  return p;
}
function Stand({p}: {p: Picture}) {
  return p.kind === 'muscle' ? <img class="art" src={`muscles/${p.art}.webp`} alt="" width="128" height="128" loading="lazy" decoding="async" draggable={false} /> : <Icon name="dumbbell" size={22} />;
}

export function Thumb({exercise, size = 56}: {exercise: Ref; size?: number}) {
  catalog.value; // a picture can appear once the library has loaded
  const p = usable(pictureFor(exercise), 'thumb');
  return <span class="thumb" data-kind={p.kind} style={{'--thumb': size + 'px'}} aria-hidden="true">
    {p.kind === 'library' ? <Image id={p.id} pose="thumb" alt="" /> : p.kind === 'provider' ? <img class="provider" src={p.url} alt="" referrerpolicy="no-referrer" loading="lazy" onError={() => fail(p.url)} /> : <Stand p={p} />}</span>;
}

const still = () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
/** Large picture. Start and end position alternate; motion can always be stopped and is off when the system asks for less.
    `still` shows the start position only, where the picture is too small for its control. */
export function Figure({exercise, entryId, class: c, controls = true, still: quiet = false}: {exercise: Ref; entryId?: string; class?: string; controls?: boolean; still?: boolean}) {
  catalog.value;
  const base: Picture = entryId ? {kind: 'library', id: entryId, poses: catalog.value.get(entryId)?.poses ?? 1} : pictureFor(exercise);
  const p = usable(base, 'a'), id = p.kind === 'library' ? p.id : '';
  const two = p.kind === 'library' && (catalog.value.get(id)?.poses ?? p.poses) === 2;
  const [playing, play] = useState(!still()), [end, setEnd] = useState(false);
  useEffect(() => { setEnd(false); }, [id]);
  useEffect(() => {
    if (quiet) setEnd(false);
    if (!two || !playing || quiet) return;
    const t = setInterval(() => { if (!document.hidden) setEnd(e => !e); }, 1300);
    return () => clearInterval(t);
  }, [id, two, playing, quiet]);
  const name = clean(exercise.title);
  return <div class={'figure' + (c ? ' ' + c : '')} data-kind={p.kind} data-pose={end ? 'b' : 'a'}>
    {p.kind === 'library' ? <><span class="pose" data-on={!end || undefined}><Image id={id} pose="a" alt={`${name}, ${two ? 'start position' : 'position'}`} eager /></span>
      {two && <span class="pose" data-on={end || undefined}><Image id={id} pose="b" alt={`${name}, end position`} eager /></span>}</>
      : p.kind === 'provider' ? <img class="provider" src={p.url} alt={`${name}, demonstration`} referrerpolicy="no-referrer" onError={() => fail(p.url)} />
        : <><Stand p={p} /><small class="figure-note">{p.kind === 'muscle' ? `Works ${artName(p.art).toLowerCase()}. No exact picture yet.` : 'No picture for this exercise yet.'}</small></>}
    {two && controls && !quiet && <button type="button" class="figure-toggle" aria-label={playing ? 'Stop movement' : 'Show movement'} onClick={() => { play(!playing); if (playing) setEnd(true); }}><Icon name={playing ? 'pause' : 'play'} size={16} /></button>}
  </div>;
}

export const hasPicture = (e: Ref): boolean => { catalog.value; return pictureFor(e).kind === 'library'; };
export const MuscleArt = ({group, art, size = 40}: {group?: string; art?: string | null; size?: number}) => (
  <span class="muscle-art" style={{'--thumb': size + 'px'}} aria-hidden="true">{art ? <img src={`muscles/${art}.webp`} alt="" width="128" height="128" loading="lazy" decoding="async" draggable={false} /> : <Icon name={group === 'Neck' ? 'user-round' : 'dumbbell'} size={18} />}</span>
);
export {entryIdFor, groupOf};
