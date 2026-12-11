import { useEffect } from 'react';
import { loadCraftScripts } from './loader.js';

function prefersReducedMotion() {
  return (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

/**
 * Cleans up detached elements from jQuery Smoove's global items array
 * so navigating across SPA pages never leaks references or throws offset() errors.
 */
function pruneDetachedSmooveItems($) {
  if (!$ || !$.fn || !$.fn.smoove || !Array.isArray($.fn.smoove.items)) return;
  $.fn.smoove.items = $.fn.smoove.items.filter(
    ($item) => $item && $item[0] && document.body.contains($item[0])
  );
}

/**
 * Stops active timers, parallax instances, and animations inside a scope element
 * before unmounting or switching SPA routes (PRD Section 7.3).
 */
export function cleanupCraftScope(scopeElement) {
  const $ = typeof window !== 'undefined' ? window.jQuery : null;
  if (!$) return;

  const $root = scopeElement ? $(scopeElement) : $('#page-content-wrapper');

  // 1. Stop slider-parallax autoplay timers & unbind slide controls
  $root.find('.slider-parallax-wrapper').each(function cleanupParallaxSlider() {
    const $slider = $(this);
    const timeoutId = $slider.data('timeout');
    if (timeoutId) {
      clearTimeout(timeoutId);
    }
    $slider.removeData('timeout').data('wait', false);
    $slider.find('.arrows .arrow, .pagination .item, .pagination').off();
  });

  // 2. Kill active GSAP TweenMax tweens inside the leaving page scope
  if (window.TweenMax && $root[0]) {
    try {
      window.TweenMax.killChildTweensOf($root[0]);
    } catch {
      // Ignore if no active tweens
    }
  }

  // 3. Destroy Jarallax instances inside the leaving page scope
  if ($.fn && typeof $.fn.jarallax === 'function') {
    $root.find('.jarallax, .themegoods-parallax').each(function cleanupJarallax() {
      if (this.jarallax) {
        try {
          $(this).jarallax('destroy');
        } catch {
          // Ignore already destroyed instance
        }
      }
    });
  }

  // 4. Destroy Tooltipster instances inside the leaving page scope
  if ($.fn && typeof $.fn.tooltipster === 'function') {
    $root.find('.tooltipstered').each(function cleanupTooltip() {
      try {
        $(this).tooltipster('destroy');
      } catch {
        // Ignore already destroyed instance
      }
    });
  }

  // 5. Detach Sticky-Kit instances if any
  $root.find('.sidebar-wrapper, .post-metro-left-wrapper').trigger('sticky_kit:detach');

  // 6. Disconnect any IntersectionObserver & remove page-namespaced jQuery listeners
  const io = $root.data('craft-smoove-io');
  if (io && typeof io.disconnect === 'function') {
    io.disconnect();
    $root.removeData('craft-smoove-io');
  }
  $(window).off('.craft');
  $(document).off('.craft');
  pruneDetachedSmooveItems($);
}

/**
 * Hook to load Craft scripts once per session and re-initialize plugins
 * on newly rendered DOM nodes after React finishes rendering (PRD Section 7.3).
 *
 * @param {string} pageKey - Unique route or content key (e.g. pathname or `${pathname}:${dataReady}`)
 * @param {object} [options]
 * @param {boolean} [options.ready=true] - Wait until dynamic API data has arrived before initializing
 * @param {React.RefObject<HTMLElement>} [options.scopeRef] - Optional container ref (defaults to #page-content-wrapper)
 */
export function useCraftPlugins(pageKey, options = {}) {
  const { ready = true, scopeRef = null } = options;

  useEffect(() => {
    if (!ready) return undefined;

    let cancelled = false;
    let rafId = 0;

    loadCraftScripts()
      .then(() => {
        if (cancelled) return;

        rafId = window.requestAnimationFrame(() => {
          if (cancelled) return;

          const $ = window.jQuery;
          if (!$) return;

          const reduced = prefersReducedMotion();
          const rootEl = scopeRef?.current || document.getElementById('page-content-wrapper');
          if (!rootEl) return;

          const $root = $(rootEl);
          pruneDetachedSmooveItems($);

          // Respect prefers-reduced-motion: disable slider autoplay & reveal elements immediately
          if (reduced) {
            $root.find('.slider-parallax-wrapper').attr('data-autoplay', '0');
            $root.find('.smoove, .elementor-invisible').css({
              opacity: 1,
              visibility: 'visible',
              transform: 'none',
            });
          }

          // 1. Trigger Elementor widget hooks on any uninitialized Elementor elements
          if (
            window.elementorFrontend &&
            window.elementorFrontend.elementsHandler &&
            typeof window.elementorFrontend.elementsHandler.runReadyTrigger === 'function'
          ) {
            $root.find('.elementor-element[data-element_type]').each(function initElementorNode() {
              const $el = $(this);
              if ($el.attr('data-craft-ready') === '1') return;

              // If reduced motion is active, strip smoove/scrollme flags before running hook
              if (reduced) {
                const rawSettings = $el.attr('data-settings');
                if (rawSettings && (rawSettings.includes('smoove') || rawSettings.includes('scrollme'))) {
                  try {
                    const parsed = JSON.parse(rawSettings);
                    parsed.craftcoffee_ext_is_smoove = 'false';
                    parsed.craftcoffee_ext_is_scrollme = 'false';
                    parsed.craftcoffee_ext_is_background_parallax = 'false';
                    $el.attr('data-settings', JSON.stringify(parsed));
                  } catch {
                    // Keep original settings on parse failure
                  }
                }
              }

              $el.attr('data-craft-ready', '1');
              window.elementorFrontend.elementsHandler.runReadyTrigger($el);
            });
          }

          // 2. Initialize Jarallax parallax blocks (when reduced motion is off)
          if (!reduced && $.fn && typeof $.fn.jarallax === 'function') {
            $root.find('.themegoods-parallax').each(function initJarallaxNode() {
              if (!this.jarallax) {
                $(this).jarallax({ speed: 0.8 });
              }
            });
          }

          // 3. Initialize standalone .smoove entrance elements + IntersectionObserver safety net
          //    so elements in/near viewport never get stuck at opacity: 0 in an SPA.
          const smooveNodes = $root.find('.smoove').toArray();
          if (!reduced && $.fn && typeof $.fn.smoove === 'function') {
            $root.find('.smoove').each(function initSmooveNode() {
              const $el = $(this);
              if ($el.hasClass('init-smoove') || $el.hasClass('smooved')) return;
              const minWidth = parseInt($el.attr('data-minwidth') || '1', 10);
              const offset = $el.attr('data-offset') || '20%';
              $el.addClass('init-smoove');
              $el.smoove({ min_width: minWidth, offset });
            });
          }

          if (smooveNodes.length > 0 && typeof IntersectionObserver !== 'undefined') {
            const revealSmooveNode = (node) => {
              node.style.opacity = '1';
              node.style.transform = 'none';
              node.classList.add('smooved');
              node.classList.remove('first_smooved');
            };

            const io = new IntersectionObserver(
              (entries) => {
                entries.forEach((entry) => {
                  if (entry.isIntersecting || entry.boundingClientRect.top < window.innerHeight) {
                    revealSmooveNode(entry.target);
                    io.unobserve(entry.target);
                  }
                });
              },
              { threshold: 0.01, rootMargin: '80px 0px 80px 0px' }
            );

            smooveNodes.forEach((node) => {
              const rect = node.getBoundingClientRect();
              if (rect.top < window.innerHeight + 80) {
                revealSmooveNode(node);
              } else {
                io.observe(node);
              }
            });

            $(rootEl).data('craft-smoove-io', io);
          } else {
            smooveNodes.forEach((node) => {
              node.style.opacity = '1';
              node.style.transform = 'none';
              node.classList.add('smooved');
            });
          }

          // 4. Initialize Lazy images if present
          if ($.fn && typeof $.fn.Lazy === 'function') {
            $root.find('img.lazy').each(function initLazyImg() {
              const $img = $(this);
              if ($img.data('craft-lazy-init')) return;
              $img.data('craft-lazy-init', true);
              $img.Lazy({
                onFinishedAll() {
                  $img.parent('div.post-featured-image-hover').removeClass('lazy');
                  $img.parent('.craftcoffee_gallery_lightbox').parent('div.gallery_grid_item').removeClass('lazy');
                  $img.parent('div.gallery_grid_item').removeClass('lazy');
                },
              });
            });
          }

          // 5. Refresh Waypoints & trigger scroll calculation for current viewport
          if (window.Waypoint && typeof window.Waypoint.refreshAll === 'function') {
            window.Waypoint.refreshAll();
          }
          $(window).trigger('scroll');
        });
      })
      .catch((err) => {
        console.error('[craft/useCraftPlugins] Failed to initialize Craft plugins:', err);
      });

    const scopeAtMount = scopeRef?.current || document.getElementById('page-content-wrapper');

    return () => {
      cancelled = true;
      if (rafId) {
        window.cancelAnimationFrame(rafId);
      }
      cleanupCraftScope(scopeAtMount);
    };
  }, [pageKey, ready, scopeRef]);
}
