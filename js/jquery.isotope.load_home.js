// Images in sections other than Home are only downloaded once their section is needed.
function filterFromHash(hash) {
  return decodeURIComponent(hash.substring(hash.indexOf('#')).replace('#filter=', '').replace(/\+/g, ' '));
}

function loadSectionImages(filter) {
  return jQuery('#container .element').filter(filter).each(function() {
    jQuery(this).find('img[loading="lazy"]').attr('loading', 'eager');
  });
}

function openSections(filter) {
  loadSectionImages(filter).addClass('opened');
}

jQuery(function(){
  // Arriving on a direct link to a section: the preloader waits for its first images,
  // the remaining slides and lightbox thumbnails follow after the page has loaded
  if (window.location.hash.indexOf('filter=') !== -1) {
    jQuery('#container .element').filter(filterFromHash(window.location.hash)).addClass('opened')
      .find('img[loading="lazy"]').not('.slides li + li img, a[data-lightbox] img').attr('loading', 'eager');
  }

  // Head start on the images when a visitor is about to open a section
  jQuery(document).on('mouseenter touchstart focusin', 'a[href*="filter="]', function(){
    loadSectionImages(filterFromHash(jQuery(this).attr('href')));
  });
});

jQuery(window).load(function(){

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

  openSections(initialFilter);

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
      e.stopImmediatePropagation(); // Stops the BBQ plugin from hearing this click event!
      
      var $this = $(this);
      changeSelectedLink( $this );
      
      var filterValue = filterFromHash($this.attr('href'));
      openSections(filterValue);
      
      // Update Isotope directly
      $container.isotope({ filter: filterValue });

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

jQuery(window).load(function(){
  setTimeout(function(){
    jQuery('#container').isotope('reLayout');
  }, 1000);
});