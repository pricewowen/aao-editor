"use strict";
/*
Ace Attorney Online - Manager main module

*/

//MODULE DESCRIPTOR
Modules.load(new Object({
	name : 'manager',
	dependencies : ['simple_page', 'events', 'language'],
	init : function() {
		
		// Load language file.
		Languages.setMainLanguage(user_language);
		Languages.requestFiles(['manager', 'offline'], function(){
			translateNode(document.body);
		});
		
		// Enable warning on deletion buttons
		var big_delete_buttons = Array.prototype.slice.call(document.querySelectorAll('.big.delete.button, [data-confirm]'));
		var big_delete_button;
		while(big_delete_button = big_delete_buttons.shift())
		{
			registerEventHandler(big_delete_button, 'click', function(e){
				var confirmDeletion = confirm(l(this.getAttribute('data-confirm') || 'confirm_delete'));
				
				if(!confirmDeletion)
				{
					e.stopPropagation();
					e.preventDefault();
					return false;
				}
			}, false);
		}
	}
}));


//INDEPENDENT INSTRUCTIONS


//EXPORTED VARIABLES


//EXPORTED FUNCTIONS


//END OF MODULE
Modules.complete('manager');
