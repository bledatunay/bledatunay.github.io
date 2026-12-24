jQuery(document).ready(function(){
	
	var mobileMax = 729.5;
	var lastWidth = jQuery(window).width();
	
	jQuery('#nav-button').click(function() {
		jQuery('#options').toggle();
		updateExpanded();
	}).keydown(function(e) {
		if ( e.which === 13 || e.which === 32 ) { // Enter, Space
			e.preventDefault();
			jQuery(this).click();
		}
	});
	
	function updateExpanded() {
		jQuery('#nav-button').attr('aria-expanded', String(jQuery('#options').is(':visible')));
	}
	
	jQuery('#options li a').click(function() {
		if ( jQuery(window).width() < mobileMax ) {
			jQuery('#options').hide();
			updateExpanded();
		}
	});
	
	jQuery(window).resize(function() {
		// Phones fire resize when the address bar slides in or out: only a width change matters
		var width = jQuery(window).width();
		if ( width === lastWidth ) { return; }
		lastWidth = width;
		jQuery('#options').toggle( width > mobileMax );
		updateExpanded();
	});
	
});
