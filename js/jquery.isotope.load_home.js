// Images outside Home start downloading once Home is showing, and a section only opens
// when all of its images are there, so they never fill in after it has opened.
var SPINNER_DELAY = 200;    // ms before the loading screen shows for a section that isn't ready
var MAX_IMAGE_WAIT = 20000; // ms after which a section opens regardless (stalled connection)

function filterFromHash(hash) {
  return decodeURIComponent(hash.substring(hash.indexOf('#')).replace('#filter=', '').replace(/\+/g, ' '));
}

function sectionImages(filter) {
  return jQuery('#container .element').filter(filter).find('img');
}

function startLoading(images) {
  jQuery(images).filter('[loading="lazy"]').attr({ decoding: 'sync', loading: 'eager' });
}

// Calls done() once every image has loaded (or failed), or after maxWait ms if given
function whenLoaded(images, done, maxWait) {
  var pending = jQuery(images).filter(function(){ return !this.complete; });
  var left = pending.length;
  var timer;
  function finish() {
    if (!done) { return; }
    var callback = done;
    done = null;
    clearTimeout(timer);
    callback();
  }
  if (!left) { finish(); return; }
  if (maxWait) { timer = setTimeout(finish, maxWait); }
  pending.one('load error', function(){
    left -= 1;
    if (!left) { finish(); }
  });
}

function markOpened(filter) {
  jQuery('#container .element').filter(filter).addClass('opened');
}

// Opens a section as soon as its images are ready; only the latest request counts
var openRequest = 0;
function openWhenReady(filter, open) {
  var request = ++openRequest;
  var images = sectionImages(filter);
  var spinner = setTimeout(function(){
    if (request === openRequest) { jQuery('#status, #preloader').stop(true, true).fadeIn(150); }
  }, SPINNER_DELAY);
  startLoading(images);
  whenLoaded(images, function(){
    clearTimeout(spinner);
    if (request !== openRequest) { return; }
    markOpened(filter);
    open();
    jQuery('#status, #preloader').stop(true, true).fadeOut(300);
  }, MAX_IMAGE_WAIT);
}

// The link that was activated may be gone now, so continue from the opened section
function focusSection(filter) {
  var $opened = jQuery('#container .element').filter(filter);
  var section = $opened.filter('.det')[0] || $opened[0];
  if (section && !document.activeElement.closest('#options')) {
    section.setAttribute('tabindex', '-1');
    section.focus({ preventScroll: true });
  }
}

// Overview cards first, then the detail pages, a few images at a time
function loadRemainingImages() {
  if (navigator.connection && navigator.connection.saveData) { return; }
  var $elements = jQuery('#container .element');
  var queue = $elements.not('.det').find('img').get()
    .concat($elements.filter('.det').find('img').get());
  function next() {
    var img = queue.shift();
    while (img && img.getAttribute('loading') !== 'lazy') { img = queue.shift(); }
    if (!img) { return; }
    startLoading(img);
    whenLoaded(img, next);
  }
  for (var i = 0; i < 4; i++) { next(); }
}

jQuery(function(){
  // Arriving on a direct link to a section: the preloader waits for its images
  if (window.location.hash.indexOf('filter=') !== -1) {
    var filter = filterFromHash(window.location.hash);
    startLoading(sectionImages(filter));
    markOpened(filter);
  }

  // Head start on the images when a visitor is about to open a section
  jQuery(document).on('mouseenter touchstart focusin', 'a[href*="filter="]', function(){
    startLoading(sectionImages(filterFromHash(jQuery(this).attr('href'))));
  });
});

jQuery(window).on("load", function(){

  var defaultOptions = {
    filter: '.home',
    sortBy: 'original-order',
    sortAscending: true,
    layoutMode: 'masonry'
  };

  // --- NEW: Read the hash on page load ---
  var initialFilter = defaultOptions.filter;
  if (window.location.hash && window.location.hash.indexOf('filter=') !== -1) {
    initialFilter = filterFromHash(window.location.hash);
  }
  // ----------------------------------------

  markOpened(initialFilter);
  startLoading(sectionImages(initialFilter));

  if ( $('.flexslider')[0] ) {
    jQuery('.flexslider').flexslider({
      animation: "slide",
      start: function(slider){
        var $container = $('#container');
        
        $container.isotope({
          itemSelector : '.element',
          masonry: { columnWidth: $container.width() / 12 },
          filter: initialFilter, // Use the detected initial filter
          sortBy: defaultOptions.sortBy,
          sortAscending: defaultOptions.sortAscending,
          layoutMode: defaultOptions.layoutMode
        });
    
        setupGlobalFilters($container);
      }
    });
  } else {
    var $container = $('#container');
    
    $container.isotope({
      itemSelector : '.element',
      masonry: { columnWidth: $container.width() / 12 },
      filter: initialFilter, // Use the detected initial filter
      sortBy: defaultOptions.sortBy,
      sortAscending: defaultOptions.sortAscending,
      layoutMode: defaultOptions.layoutMode
    });

    setupGlobalFilters($container);
  }

  loadRemainingImages(); // after the sliders have cloned their end slides

  function setupGlobalFilters($container) {
    var $optionSets = $('#options').find('.option-set');

    function changeSelectedLink( $elem ) {
      // 1. Remove selected from the clicked link's local menu group
      $elem.parents('.option-set').find('.selected').removeClass('selected');
      $elem.addClass('selected');

      // 2. Sync active classes globally: find ANY matching filter link on the page and light it up
      var currentHref = $elem.attr('href');
      $('a[href="' + currentHref + '"]').each(function() {
        $(this).parents('.option-set').find('.selected').removeClass('selected');
        $(this).addClass('selected');
      });
    }

    // --- NEW: Highlight the active link on page load if a hash exists ---
    if (window.location.hash && window.location.hash.indexOf('filter=') !== -1) {
      // Find the link that matches the current hash and trigger the visual selection
      var $matchingLink = $('a[href*="' + window.location.hash + '"]').first();
      if ($matchingLink.length) {
        changeSelectedLink($matchingLink);
      }
    }
    // -------------------------------------------------------------------

    $(document).off('click', 'a[href*="filter="]').on('click', 'a[href*="filter="]', function(e){
      e.preventDefault(); 
      e.stopImmediatePropagation();
      
      var $this = $(this);
      changeSelectedLink( $this );
      
      var filterValue = filterFromHash($this.attr('href'));
      
      // Update Isotope directly
      var byKeyboard = e.originalEvent && e.originalEvent.detail === 0;
      openWhenReady(filterValue, function(){
        $container.isotope({ filter: filterValue });
        if (byKeyboard) { focusSection(filterValue); }
      });

      // FORCE STRIP URL: Replaces the address bar layout instantly with zero hash traces
      if (history.replaceState) {
        history.replaceState(null, document.title, window.location.pathname + window.location.search);
      }
      
      return false;
    });

    // Clean up the hash from the address bar AFTER everything has been initialized
    if (window.location.hash.indexOf('filter=') !== -1 && history.replaceState) {
      history.replaceState(null, document.title, window.location.pathname + window.location.search);
    }
  }
    
});

jQuery(window).on("load", function(){
  setTimeout(function(){
    jQuery('#container').isotope('reLayout');
  }, 1000);
});