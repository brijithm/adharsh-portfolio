import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { fmt } from '../../lib/time.js';

function getFields(category, item) {
  const title = item ? item.title : category.name;
  const body = item?.description || category.description;
  const metaRows = item
    ? [
        { label: 'Discipline', value: category.name },
        { label: 'Format', value: item.aspect },
        { label: 'Runtime', value: fmt(item.duration) },
      ]
    : [
        { label: 'Discipline', value: category.name },
        { label: 'Deliverables', value: `${category.landscape.length + category.portrait.length} cuts` },
      ];
  return { title, body, metaRows };
}

// Left sticky description card for Skills section.
// Card itself remains stationary; ONLY its inner text content animates:
// Phase 1: Existing text fades out smoothly -> new content container fades in.
// Phase 2: New title, description, discipline, format, and runtime reveal character by character.
export default function SkillDescription({ category, item }) {
  const targetKey = `${category.id}::${item ? item.id : 'cat'}`;
  const [shown, setShown] = useState(() => ({ category, item, key: targetKey }));

  const stageRef = useRef(null);
  const titleRef = useRef(null);
  const bodyRef = useRef(null);
  const metaRefs = useRef([]);

  const isFirstMount = useRef(true);
  const shownKeyRef = useRef(shown.key);
  shownKeyRef.current = shown.key;

  // Separate refs per phase so Effect cleanups never cancel each other
  const fadeOutAnimRef = useRef(null);
  const fadeInAnimRef = useRef(null);
  const typeRafRef = useRef(0);
  const hoverRunRef = useRef(0);
  const typeRunRef = useRef(0);

  const { title, body, metaRows } = useMemo(
    () => getFields(shown.category, shown.item),
    [shown.category, shown.item]
  );

  // Phase 1a: Trigger fade-out whenever hovered reel (`targetKey`) changes
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return undefined;

    if (shownKeyRef.current === targetKey) {
      return undefined;
    }

    const myHover = ++hoverRunRef.current;

    // Cancel any ongoing fade-out, fade-in, or typing before starting new fade-out
    if (typeRafRef.current) {
      cancelAnimationFrame(typeRafRef.current);
      typeRafRef.current = 0;
    }
    if (fadeInAnimRef.current) {
      try { fadeInAnimRef.current.cancel(); } catch {}
      fadeInAnimRef.current = null;
    }
    if (fadeOutAnimRef.current) {
      try { fadeOutAnimRef.current.cancel(); } catch {}
      fadeOutAnimRef.current = null;
    }

    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    if (typeof stage.animate !== 'function') {
      setShown({ category, item, key: targetKey });
      return undefined;
    }

    const anim = stage.animate(
      reduced
        ? [{ opacity: 1 }, { opacity: 0 }]
        : [
            { opacity: 1, transform: 'translateY(0)' },
            { opacity: 0, transform: 'translateY(-4px)' },
          ],
      { duration: reduced ? 130 : 160, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', fill: 'forwards' }
    );
    fadeOutAnimRef.current = anim;

    anim.finished
      .then(() => {
        if (hoverRunRef.current !== myHover) return;
        fadeOutAnimRef.current = null;
        stage.style.opacity = '0';
        setShown({ category, item, key: targetKey });
      })
      .catch(() => {
        // Cancelled by a newer hover
      });

    return () => {
      if (fadeOutAnimRef.current === anim) {
        try { anim.cancel(); } catch {}
        fadeOutAnimRef.current = null;
      }
    };
  }, [targetKey, category, item]);

  // Phase 1b + Phase 2: When `shown.key` commits, clear live text, fade in & type progressively
  useLayoutEffect(() => {
    const stage = stageRef.current;
    if (!stage) return undefined;

    const myType = ++typeRunRef.current;

    const fillFullText = () => {
      if (titleRef.current) titleRef.current.textContent = title;
      if (bodyRef.current) bodyRef.current.textContent = body;
      metaRows.forEach((r, i) => {
        if (metaRefs.current[i]) metaRefs.current[i].textContent = r.value;
      });
    };

    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    if (isFirstMount.current) {
      isFirstMount.current = false;
      stage.style.opacity = '1';
      stage.style.transform = 'translateY(0)';
      fillFullText();
      return undefined;
    }

    // Clear live nodes synchronously before paint so old text never shows over new fade-in
    if (titleRef.current) titleRef.current.textContent = '';
    if (bodyRef.current) bodyRef.current.textContent = '';
    metaRows.forEach((_, i) => {
      if (metaRefs.current[i]) metaRefs.current[i].textContent = '';
    });

    if (typeof stage.animate === 'function') {
      const fadeIn = stage.animate(
        reduced
          ? [{ opacity: 0 }, { opacity: 1 }]
          : [
              { opacity: 0, transform: 'translateY(6px)' },
              { opacity: 1, transform: 'translateY(0)' },
            ],
        { duration: reduced ? 240 : 300, easing: 'cubic-bezier(0.16, 1, 0.3, 1)', fill: 'forwards' }
      );
      fadeInAnimRef.current = fadeIn;
      fadeIn.finished
        .then(() => {
          if (typeRunRef.current === myType) {
            fadeInAnimRef.current = null;
            stage.style.opacity = '1';
            stage.style.transform = 'translateY(0)';
          }
        })
        .catch(() => {});
    } else {
      stage.style.opacity = '1';
      stage.style.transform = 'translateY(0)';
    }

    const TYPE_DELAY_MS = reduced ? 30 : 60;
    const TITLE_CPS = reduced ? 42 : 28;
    const BODY_CPS = reduced ? 88 : 58;
    const META_CPS = reduced ? 64 : 42;

    const tTitle = (title.length / TITLE_CPS) * 1000;
    const tBody = (body.length / BODY_CPS) * 1000;
    const totalMeta = metaRows.reduce((s, r) => s + r.value.length, 0);
    const tMeta = (totalMeta / META_CPS) * 1000;

    const t0 = performance.now();

    const tick = (now) => {
      if (typeRunRef.current !== myType) return;
      const elapsed = now - t0;

      if (elapsed < TYPE_DELAY_MS) {
        typeRafRef.current = requestAnimationFrame(tick);
        return;
      }

      const t = elapsed - TYPE_DELAY_MS;

      if (titleRef.current) {
        const titleChars = t >= tTitle ? title.length : Math.floor((t / 1000) * TITLE_CPS);
        const nextTitle = title.slice(0, titleChars);
        if (titleRef.current.textContent !== nextTitle) {
          titleRef.current.textContent = nextTitle;
        }
      }

      if (bodyRef.current) {
        const bt = Math.max(0, t - tTitle);
        const bodyChars = bt >= tBody ? body.length : Math.floor((bt / 1000) * BODY_CPS);
        const nextBody = body.slice(0, bodyChars);
        if (bodyRef.current.textContent !== nextBody) {
          bodyRef.current.textContent = nextBody;
        }
      }

      const mt = Math.max(0, t - tTitle - tBody);
      let budget = mt >= tMeta ? totalMeta : Math.floor((mt / 1000) * META_CPS);
      metaRows.forEach((row, i) => {
        const el = metaRefs.current[i];
        if (!el) return;
        const take = Math.max(0, Math.min(row.value.length, budget));
        const nextVal = row.value.slice(0, take);
        if (el.textContent !== nextVal) {
          el.textContent = nextVal;
        }
        budget -= row.value.length;
      });

      if (t < tTitle + tBody + tMeta) {
        typeRafRef.current = requestAnimationFrame(tick);
      } else {
        typeRafRef.current = 0;
        fillFullText();
      }
    };

    typeRafRef.current = requestAnimationFrame(tick);

    return () => {
      if (typeRafRef.current) {
        cancelAnimationFrame(typeRafRef.current);
        typeRafRef.current = 0;
      }
      if (fadeInAnimRef.current) {
        try { fadeInAnimRef.current.cancel(); } catch {}
        fadeInAnimRef.current = null;
      }
    };
  }, [shown.key, title, body, metaRows]);

  return (
    <aside className="panel sk-desc" aria-live="polite">
      <div ref={stageRef} className="sk-desc__stage">
        <div className="sk-desc__eyebrow">
          <span className="section__label">Category</span>
          <span className="sk-desc__cat-pill">{shown.category.name}</span>
        </div>

        <h3 className="sk-desc__title sk-type-box">
          <span className="sk-type-box__sizer" aria-hidden="true">{title}</span>
          <span className="sk-type-box__live" ref={titleRef} />
        </h3>

        <p className="sk-desc__text sk-type-box">
          <span className="sk-type-box__sizer" aria-hidden="true">{body}</span>
          <span className="sk-type-box__live" ref={bodyRef} />
        </p>

        <dl className="sk-desc__meta">
          {metaRows.map((row, idx) => (
            <div key={row.label}>
              <dt>{row.label}</dt>
              <dd className="sk-type-box sk-meta-dd">
                <span className="sk-type-box__sizer" aria-hidden="true">{row.value}</span>
                <span
                  className="sk-type-box__live sk-type-box__live--right"
                  ref={(el) => { metaRefs.current[idx] = el; }}
                />
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </aside>
  );
}
