jQuery(document).ready(function(){
	
	var mobileMax = 729.5;
	var lastWidth = jQuery(window).width();
	
	jQuery('#nav-button').click(function() {
		jQuery('#options').toggle();
	});
	
	jQuery('#options li a').click(function() {
		if ( jQuery(window).width() < mobileMax ) {
			jQuery('#options').hide();
		}
	});
	
	jQuery(window).resize(function() {
		// Phones fire resize when the address bar slides in or out: only a width change matters
		var width = jQuery(window).width();
		if ( width === lastWidth ) { return; }
		lastWidth = width;
		jQuery('#options').toggle( width > mobileMax );
	});
	
});
