"use strict";
/*
Ace Attorney Online - Player image loader

*/

//MODULE DESCRIPTOR
Modules.load(new Object({
	name : 'player_images',
	dependencies : ['trial', 'default_data', 'frame_data', 'events', 'page_loaded', 'loading_bar'],
	init : function()
	{
		if(trial_data)
		{
			// If there is data to preload...
			// Set preload object
			var loading_screen = document.getElementById('screen-loading');
			var images_loading_label = document.createElement('p');
			images_loading_label.setAttribute('data-locale-content', 'loading_images');
			loading_screen.appendChild(images_loading_label);
			images_loading = new LoadingBar();
			loading_screen.appendChild(images_loading.element);
			translateNode(images_loading_label);
			
			var img_container = document.createElement('div');
			img_container.style.width = '1px';
			img_container.style.height = '1px';
			img_container.style.overflow = 'hidden';
			document.body.appendChild(img_container);

			// Load all evidence icons
			for(var i = 1; i < trial_data.evidence.length; i++)
			{
				preloadImage(getEvidenceIconUrl(trial_data.evidence[i]), img_container, `Evidence icon #${trial_data.evidence[i].id}`);
			}

			// Load all profile images
			for(var i = 1; i < trial_data.profiles.length; i++)
			{
				var profile = trial_data.profiles[i];
				preloadImage(getProfileIconUrl(profile), img_container, `Profile icon ID #${profile.id}`); // Profile icon
				
				for(var j = 0; j < profile.custom_sprites.length; j++) // Custom sprites
				{
					let imgOriginInfo = `Character ID #${profile.id}, pose "${profile.custom_sprites[j].name}"`;

					preloadImage(profile.custom_sprites[j].talking, img_container, `${imgOriginInfo} talking`);
					preloadImage(profile.custom_sprites[j].still, img_container, `${imgOriginInfo} still`);
					if(profile.custom_sprites[j].startup)
					{
						preloadImage(profile.custom_sprites[j].startup, img_container, `${imgOriginInfo} startup`);
					}
				}

				for(var j = 1; j <= default_profiles_nb[profile.base]; j++) // Default sprites
				{
					let imgOriginInfo = `Default sprite "${profile.base}", index #${j}`;

					preloadImage(getDefaultSpriteUrl(profile.base, j, 'talking'), img_container, `${imgOriginInfo} talking`); 
					preloadImage(getDefaultSpriteUrl(profile.base, j, 'still'), img_container, `${imgOriginInfo} still`);
					if(default_profiles_startup[profile.base + '/' + j])
					{
						preloadImage(getDefaultSpriteUrl(profile.base, j, 'startup'), img_container, `${imgOriginInfo} startup`);
					}
				}
			}
			
			// Load all place images
			for(var i = 1; i < trial_data.places.length; i++) // Custom places
			{
				preloadPlaceImages(trial_data.places[i], img_container, `Custom place ID #${trial_data.places[i].id}`);
			}
			
			for(var i in default_places) // Default places
			{
				preloadPlaceImages(default_places[i], img_container, `Default place ID #${default_places[i].id}`);
			}
			
			// Load all popup images
			for(var i = 1; i < trial_data.popups.length; i++) // Custom places
			{
				preloadImage(getPopupUrl(trial_data.popups[i]), img_container, `Popup image ID #${trial_data.popups[i].id}`);
			}
		}
	}
}));

//INDEPENDENT INSTRUCTIONS
var images_loading;
var nb_images_to_load = 0;
var nb_images_loaded = 0;
var nb_images_failed = 0;

function preloadImage(uri, img_container, imgOriginInfo)
{
	images_loading.addOne();
	
	var img = new Image();
	registerEventHandler(img, 'load', images_loading.loadedOne, false);
	registerEventHandler(img, 'error', images_loading.failedOne.bind(images_loading, `Image ${imgOriginInfo} ${uri}`), false);
	
	img.src = uri;
	
	if(img_container)
	{
		img_container.appendChild(img);
	}
}

function preloadPlaceImages(place, img_container, imgOriginInfo)
{
	var background = getObjectDescriptor(place.background, 'bg_subdir');
	if(background.uri) // Place background if it's a picture
	{
		preloadImage(background.uri, img_container, `${imgOriginInfo}'s background`); 
	}
			
	for(var j = 0; j < place.background_objects.length; j++) // Backgroud objects
	{
		if(place.background_objects[j].image) preloadImage(getObjectDescriptor(place.background_objects[j], img_container).uri, img_container, `${imgOriginInfo}, Background object #${place.background_objects[j].id}`);
	}
	
	for(var j = 0; j < place.foreground_objects.length; j++) // Backgroud objects
	{
		if(place.foreground_objects[j].image) preloadImage(getObjectDescriptor(place.foreground_objects[j], img_container).uri, img_container, `${imgOriginInfo}, Foreground object #${place.foreground_objects[j].id}`);
	}
}

//EXPORTED VARIABLES


//EXPORTED FUNCTIONS


//END OF MODULE
Modules.complete('player_images');
