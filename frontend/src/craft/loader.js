/**
 * Sequential once-per-session loader for Craft jQuery & Elementor plugins.
 * Preserves the exact script execution order specified in PRD Section 3.2 & 7.3.
 * Never invoked on /admin/* routes.
 */

const CRAFT_SCRIPT_SEQUENCE = [
  // 1. jQuery & jQuery UI core/datepicker
  { src: '/craft/js/jquery.js', id: 'craft-jquery', afterLoad: setupGlobalsAfterJQuery },
  { src: '/craft/js/ui/core.min.js', id: 'craft-jquery-ui-core' },
  { src: '/craft/js/ui/datepicker.min.js', id: 'craft-jquery-ui-datepicker', afterLoad: setupDatepickerDefaults },

  // 2. ImagesLoaded & Masonry
  { src: '/craft/js/imagesloaded.min.js', id: 'craft-imagesloaded' },
  { src: '/craft/js/masonry.min.js', id: 'craft-masonry' },

  // 3. CraftCoffee Elementor extensions
  { src: '/craft/js/craftcoffee-elementor/jquery.lazy.js', id: 'craft-lazy' },
  { src: '/craft/js/craftcoffee-elementor/modulobox.js', id: 'craft-modulobox' },
  { src: '/craft/js/craftcoffee-elementor/jquery.parallax-scroll.js', id: 'craft-parallax-scroll' },
  { src: '/craft/js/craftcoffee-elementor/jquery.smoove.js', id: 'craft-smoove' },
  { src: '/craft/js/craftcoffee-elementor/parallax.js', id: 'craft-parallax' },
  { src: '/craft/js/craftcoffee-elementor/jarallax.js', id: 'craft-jarallax' },
  { src: '/craft/js/craftcoffee-elementor/jquery.sticky-kit.min.js', id: 'craft-sticky-kit' },
  { src: '/craft/js/craftcoffee-elementor/craftcoffee-elementor.js', id: 'craft-elementor-ext' },

  // 4. Effects, GSAP TweenMax, Waypoints, Stellar
  { src: '/craft/js/ui/effect.min.js', id: 'craft-jquery-ui-effect' },
  { src: '/craft/js/craftcoffee-elementor/tweenmax.min.js', id: 'craft-tweenmax' },
  { src: '/craft/js/plugins/waypoints.min.js', id: 'craft-waypoints' },
  { src: '/craft/js/plugins/jquery-stellar.js', id: 'craft-stellar' },

  // 5. Craft theme plugins, custom behaviors & Tooltipster
  { src: '/craft/js/plugins/craftcoffee-plugins.js', id: 'craft-theme-plugins' },
  { src: '/craft/js/plugins/craftcoffee-custom.js', id: 'craft-theme-custom' },
  { src: '/craft/js/plugins/jquery-tooltipster.js', id: 'craft-tooltipster' },

  // 6. Loftloader, WebFont, Flickity
  { src: '/craft/js/plugins/loftloader.min.js', id: 'craft-loftloader' },
  { src: '/craft/js/plugins/webfont.js', id: 'craft-webfont' },
  { src: '/craft/js/craftcoffee-elementor/flickity.pkgd.js', id: 'craft-flickity' },

  // 7. Elementor frontend dependencies
  { src: '/craft/js/elementor/frontend-modules.min.js', id: 'craft-el-frontend-modules' },
  { src: '/craft/js/ui/position.min.js', id: 'craft-jquery-ui-position' },
  { src: '/craft/js/elementor/dialog.min.js', id: 'craft-el-dialog' },
  { src: '/craft/js/elementor/waypoints.min.js', id: 'craft-el-waypoints' },
  { src: '/craft/js/elementor/swiper.min.js', id: 'craft-el-swiper' },

  // 8. Elementor frontend runtime (reads window.elementorFrontendConfig)
  { src: '/craft/js/elementor/frontend.min.js', id: 'craft-el-frontend', afterLoad: finalizeCraftSpaAdapter },
];

let loaderPromise = null;
let isLoaded = false;

function setupGlobalsAfterJQuery() {
  if (typeof window === 'undefined') return;

  if (window.jQuery && !window.$) {
    window.$ = window.jQuery;
  }

  // Exact global parameters required by Craft scripts (from home-3.html lines 2059, 2071, 2078, 2105)
  window.tgAjax = {
    ajaxurl: '#',
    ajax_nonce: 'ab2451ad72',
  };

  window.craftcoffeePluginParams = {
    backTitle: 'Back',
  };

  window.craftcoffeeParams = {
    menulayout: 'leftalign',
    fixedmenu: '1',
    footerreveal: '',
    headercontent: 'content',
    lightboxthumbnails: 'thumbnail',
    lightboxtimer: '7000',
  };

  window.elementorFrontendConfig = {
    environmentMode: { edit: false, wpPreview: false },
    i18n: {
      shareOnFacebook: 'Share on Facebook',
      shareOnTwitter: 'Share on Twitter',
      pinIt: 'Pin it',
      download: 'Download',
      downloadImage: 'Download image',
      fullscreen: 'Fullscreen',
      zoom: 'Zoom',
      share: 'Share',
      playVideo: 'Play Video',
      previous: 'Previous',
      next: 'Next',
      close: 'Close',
    },
    is_rtl: false,
    breakpoints: { xs: 0, sm: 480, md: 768, lg: 1025, xl: 1440, xxl: 1600 },
    version: '3.0.11',
    is_static: false,
    legacyMode: { elementWrappers: true },
    urls: { assets: '/craft/js/elementor/' },
    settings: { page: [], editorPreferences: [] },
    kit: {
      global_image_lightbox: 'yes',
      lightbox_enable_counter: 'yes',
      lightbox_enable_fullscreen: 'yes',
      lightbox_enable_zoom: 'yes',
      lightbox_enable_share: 'yes',
      lightbox_title_src: 'title',
      lightbox_description_src: 'description',
    },
    post: {
      id: 4462,
      title: 'Himar Coffee Garut',
      excerpt: '',
      featuredImage: false,
    },
  };
}

function setupDatepickerDefaults() {
  const $ = window.jQuery;
  if ($ && $.datepicker) {
    $.datepicker.setDefaults({
      closeText: 'Close',
      currentText: 'Today',
      monthNames: [
        'January', 'February', 'March', 'April', 'May', 'June',
        'July', 'August', 'September', 'October', 'November', 'December',
      ],
      monthNamesShort: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
      nextText: 'Next',
      prevText: 'Previous',
      dayNames: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
      dayNamesShort: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
      dayNamesMin: ['S', 'M', 'T', 'W', 'T', 'F', 'S'],
      dateFormat: 'MM d, yy',
      firstDay: 1,
      isRTL: false,
    });
  }
}

function finalizeCraftSpaAdapter() {
  const $ = window.jQuery;
  if (!$) return;

  // 1. Prevent craftcoffee-plugins.js from intercepting React Router <Link> clicks in #mobile_main_menu
  //    (which otherwise forces window.location.href full-page reload) and prevent setNav() from re-binding on every resize.
  $('body').off('click', '.mobile-main-nav li a, #side-sub-menu li a');
  $.fn.setNav = function setNavSpaSafe() {
    return this;
  };

  // 2. Mark any Elementor elements that were already initialized by frontend.min.js initial boot
  //    so useCraftPlugins will not double-initialize them on first mount.
  $('.elementor-element[data-element_type]').attr('data-craft-ready', '1');

  // 3. jquery.smoove.js binds its scroll listener inside $(window).on('load', ...).
  //    When scripts load dynamically after window.onload has already fired, trigger 'load' handlers
  //    if smoove items exist so entrance animations activate immediately on scroll.
  if (document.readyState === 'complete' && $.fn.smoove) {
    $(window).triggerHandler('load');
  }
}

function injectScriptSequential({ src, id, afterLoad }) {
  return new Promise((resolve, reject) => {
    const existing = document.getElementById(id);
    if (existing && existing.getAttribute('data-loaded') === '1') {
      if (afterLoad) afterLoad();
      resolve();
      return;
    }

    if (existing) {
      existing.remove();
    }

    const script = document.createElement('script');
    script.id = id;
    script.src = src;
    script.type = 'text/javascript';
    script.async = false;

    script.onload = () => {
      script.setAttribute('data-loaded', '1');
      try {
        if (afterLoad) afterLoad();
      } catch (err) {
        // Keep loader resilient while surfacing unexpected issues in development
        console.warn(`[craft/loader] Post-load hook warning for ${id}:`, err);
      }
      resolve();
    };

    script.onerror = () => {
      reject(new Error(`Failed to load Craft script: ${src}`));
    };

    document.body.appendChild(script);
  });
}

export function loadCraftScripts() {
  if (typeof window === 'undefined') {
    return Promise.resolve();
  }

  if (isLoaded) {
    return Promise.resolve();
  }

  if (loaderPromise) {
    return loaderPromise;
  }

  loaderPromise = (async () => {
    for (const item of CRAFT_SCRIPT_SEQUENCE) {
      await injectScriptSequential(item);
    }
    isLoaded = true;
  })().catch((error) => {
    loaderPromise = null;
    throw error;
  });

  return loaderPromise;
}

export function isCraftScriptsLoaded() {
  return isLoaded;
}
