"use strict";
/*
Ace Attorney Offline Editor - Main module of the page that exports for AAO Offline Player

*/

//MODULE DESCRIPTOR
Modules.load(new Object({
	name : 'export_player',
	dependencies : ['simple_page', 'events', 'language', 'nodes', 'web_links', 'case_files', 'default_data'],
	init : function() {
		var button = document.getElementById('player-start');
		if(!button)
		{
			return; // Nothing to export
		}
		
		Languages.setMainLanguage(user_language);
		Languages.requestFiles(['editor', 'offline'], function(){
			var status = document.getElementById('player-status');
			registerEventHandler(button, 'click', function(){
				button.disabled = true;
				removeClass(status, 'error');
				document.getElementById('player-missing').hidden = document.getElementById('player-jumps').hidden = document.getElementById('player-done').hidden = true;
				
				var options = JSON.parse(button.getAttribute('data-trials'));
				var series_box = document.getElementById('player-series');
				exportForPlayer(options, !!series_box && series_box.checked, function(done, total){
					setNodeTextContents(status, l('player_working').replace('<done>', done).replace('<total>', total));
				}).then(function(result){
					saveCaseFile(result.file, result.title);
					showMissingFiles(result.missing);
					setNodeTextContents(document.getElementById('player-jumps-list'), result.jumps.join(', '));
					document.getElementById('player-jumps').hidden = result.jumps.length === 0;
					document.getElementById('player-done').hidden = false;
					setNodeTextContents(status, l('player_done'));
				}, function(error){
					var known = /^(export|player|error)_\w+$/.test(error.message);
					addClass(status, 'error');
					setNodeTextContents(status, (error.trial_title ? error.trial_title + ': ' : '')
						+ (known ? l(error.message) : l('player_failed') + ' (' + error.message + ')'));
				}).then(function(){
					button.disabled = false;
				});
			}, false);
			
			button.disabled = false;
		});
	}
}));

//INDEPENDENT INSTRUCTIONS

// Pictures that AAO's places, psyche locks and voices use. Any trial can need them.
function listCommonFiles(trial)
{
	var files = new Set([UNKNOWN_ICON]);
	
	for(var id in default_places)
	{
		var place = default_places[id];
		[place.background].concat(place.background_objects, place.foreground_objects).forEach(function(object){
			if(object && object.image && object.image.indexOf(cfg.picture_dir) === 0)
			{
				files.add('images/' + object.image.substr(cfg.picture_dir.length));
			}
		});
	}
	
	[1, 2, 3].forEach(function(voice){
		['opus', 'wav', 'mp3'].forEach(function(extension){
			files.add('voices/voice_singleblip_' + voice + '.' + extension);
		});
	});
	
	var lock_types = new Set();
	getRows(trial, 'scenes').forEach(function(scene){
		(scene.dialogues || []).forEach(function(dialogue){
			((dialogue && dialogue.locks || {}).locks_to_display || []).forEach(function(lock){
				lock_types.add(lock.type);
			});
		});
	});
	if(lock_types.size > 0)
	{
		files.add('images/psycheLocks/fg_chains_appear.gif');
		files.add('images/psycheLocks/fg_chains_disappear.gif');
		lock_types.forEach(function(type){
			files.add('images/psycheLocks/' + type + '_appears.gif');
			files.add('images/psycheLocks/' + type + '_explodes.gif');
		});
	}
	
	return files;
}

// Built-in files that a trial uses, whether through its lists or directly in a frame
function listBuiltInFilesUsed(trial)
{
	var files = listCommonFiles(trial);
	
	forEachTrialFile(trial, function(file){
		if(file.built_in)
		{
			files.add(file.built_in);
		}
	});
	
	var bases = new Map([[0, 'Juge']]);
	getRows(trial, 'profiles').forEach(function(profile){
		bases.set(profile.id, profile.base);
		if(!profile.icon && profile.base)
		{
			files.add(getBuiltInPath('icon', profile.base));
		}
	});
	
	getRows(trial, 'frames').forEach(function(frame){
		(frame.characters || []).forEach(function(character){
			var base = bases.get(character && character.profile_id);
			if(base && character.sprite_id < 0)
			{
				var sprite = base + '/' + (- character.sprite_id);
				files.add('images/chars/' + sprite + '.gif');
				files.add('images/charsStill/' + sprite + '.gif');
				if(default_profiles_startup[sprite])
				{
					files.add('images/charsStartup/' + sprite + '.gif');
				}
			}
		});
		(frame.popups || []).forEach(function(popup){
			if(popup && popup.popup_id && isNaN(popup.popup_id))
			{
				files.add(getBuiltInPath('popup', popup.popup_id));
			}
		});
		if(typeof frame.place == 'string' && frame.place && isNaN(frame.place))
		{
			files.add(getBuiltInPath('background', frame.place));
		}
	});
	
	return files;
}

// Loads a file from the editor. Returns null if it is not there.
async function loadLocalFile(url)
{
	// The browser can't open other places on this PC, such as C:\a.png
	if(!URL.canParse(url, document.baseURI) || new URL(url, document.baseURI).origin !== window.location.origin)
	{
		return null;
	}
	var response = await fetch(url);
	return response.ok ? new Uint8Array(await response.arrayBuffer()) : null;
}

async function loadTrial(part)
{
	var response = await fetch('export_player.php?data&trial_id=' + part.trial_id);
	var answer = await response.json().catch(function(){ return {error: 'export_unreadable'}; });
	if(answer.error)
	{
		var error = new Error(answer.error);
		error.trial_title = part.title; // Says which part of a series it is about
		throw error;
	}
	return answer;
}

/*
Makes the case file.
options: trial_id of the chosen trial, title of its series, and parts (trial_id, id in the player, title)
Returns a promise for {file, title, missing, jumps}. jumps lists the frames that led to a trial outside of the file.
*/
async function exportForPlayer(options, whole_series, showProgress)
{
	var parts = options.parts.filter(function(part){ return whole_series || part.trial_id === options.trial_id; });
	var new_ids = new Map(parts.map(function(part){ return [String(part.trial_id), part.id]; }));
	// A trial exported alone still needs its series: its ending can ask for the next part, and then finds none
	var sequence = options.title ? {
		title: options.title,
		list: parts.map(function(part){ return {id: part.id, title: part.title}; })
	} : null;
	var zip = createZipWriter();
	var missing = new Array();
	var jumps = new Array();
	var asset_names = new Set(); // In lower case, because Windows ignores case
	var date = new Date().toISOString().replace(/\.\d+Z$/, 'Z');
	
	for(var p = 0; p < parts.length; p++)
	{
		var folder = whole_series ? parts[p].id + '/' : '';
		var loaded = await loadTrial(parts[p]);
		var trial = loaded.trial;
		var asset_map = new Object();
		var web_links = new Map();
		var counts = {own: 0, shared: 0, size: 0};
		
		// Files on this PC go in the case. Links stay as they are, and the player can download them.
		var local_files = new Map();
		forEachTrialFile(trial, function(file){
			if(file.address === null || /^data:/i.test(file.address))
			{
				return;
			}
			if(/^https?:\/\//i.test(file.address))
			{
				web_links.set(file.address, {url: file.address, asset_type: {
					icon: 'icon', evidence: 'evidence', background: 'background', popup: 'popup', music: 'music', sound: 'sound', other: 'sprite'
				}[file.kind], local_path: '', error: 'Not included in the export'});
				return;
			}
			if(!local_files.has(file.address))
			{
				local_files.set(file.address, []);
			}
			local_files.get(file.address).push(file);
		});
		
		var built_in_files = Array.from(listBuiltInFilesUsed(trial));
		var total = local_files.size + built_in_files.length;
		var done = 0;
		function showPartProgress()
		{
			showProgress(Math.round((p + ++done / total) / parts.length * 100), 100);
		}
		
		for(var pair of local_files)
		{
			var contents = await loadLocalFile(pair[0]);
			if(contents)
			{
				// The player refuses names with two dots in a row
				var name = decodeAddress(pair[0]).replace(/^.*\//, '').replace(/[^A-Za-z0-9._-]+/g, '-').replace(/\.{2,}/g, '.');
				for(var i = 2, unique = name; asset_names.has((folder + unique).toLowerCase()); i++)
				{
					unique = i + '-' + name;
				}
				asset_names.add((folder + unique).toLowerCase());
				zip.add(folder + 'assets/' + unique, contents);
				asset_map['assets/' + unique] = 'assets/' + unique;
				pair[1].forEach(function(file){ file.setAddress('case/' + parts[p].id + '/assets/' + unique); });
				counts.own++;
				counts.size += contents.length;
			}
			else
			{
				missing.push(l('tab_' + pair[1][0].tab) + ' / ' + pair[1][0].name + ': ' + pair[0]);
			}
			showPartProgress();
		}
		
		for(var i = 0; i < built_in_files.length; i++)
		{
			var path = 'defaults/' + decodeAddress(built_in_files[i]);
			if(!zip.has(path))
			{
				var contents = await loadLocalFile(getBuiltInUrl(built_in_files[i]));
				if(contents)
				{
					zip.add(path, contents);
					counts.size += contents.length;
				}
				else if(missing.indexOf(built_in_files[i]) === -1)
				{
					missing.push(built_in_files[i]);
				}
			}
			if(zip.has(path))
			{
				asset_map[path] = path;
				counts.shared++;
			}
			showPartProgress();
		}
		
		// Jumps between parts use the player's numbers
		getRows(trial, 'frames').forEach(function(frame){
			var parameters = (frame.action_parameters || {}).global || {};
			var target = /^val=(\d+)$/.exec(parameters.target_part);
			if(frame.action_name != 'GameOver' || !target)
			{
				return;
			}
			if(new_ids.has(target[1]))
			{
				parameters.target_part = 'val=' + new_ids.get(target[1]);
			}
			else if(parameters.action == 'val=2')
			{
				parameters.action = 'val=0'; // That trial is not in the file, so end here
				jumps.push(frame.id);
			}
		});
		
		var info = loaded.info;
		zip.add(folder + 'manifest.json', JSON.stringify({
			case_id: info.id,
			title: info.title,
			author: info.author,
			language: info.language,
			download_date: date,
			format: 'Def6',
			sequence: sequence,
			assets: {
				case_specific: counts.own,
				shared_defaults: counts.shared,
				total_downloaded: counts.own + counts.shared,
				total_size_bytes: counts.size
			},
			asset_map: asset_map,
			failed_assets: Array.from(web_links.values()),
			has_plugins: false,
			has_case_config: false
		}, null, 2));
		zip.add(folder + 'trial_info.json', JSON.stringify({
			id: info.id,
			title: info.title,
			author: info.author,
			author_id: info.author_id,
			language: info.language,
			format: 'Def6',
			can_read: true,
			can_write: false,
			last_edit_date: info.last_edit_date,
			sequence: sequence
		}, null, 2));
		zip.add(folder + 'trial_data.json', JSON.stringify(trial));
	}
	
	if(whole_series)
	{
		zip.add('sequence.json', JSON.stringify(sequence, null, 2));
	}
	return {file: zip.finish(), title: whole_series ? options.title : parts[0].title, missing: missing, jumps: jumps};
}

function saveCaseFile(file, title)
{
	var url = URL.createObjectURL(file);
	var link = document.createElement('a');
	link.href = url;
	link.download = (title.replace(/[\\\/:*?"<>|\x00-\x1F]+/g, ' ').replace(/\s+/g, ' ').replace(/^[ .]+|[ .]+$/g, '').substr(0, 100) || 'trial') + '.aaocase';
	link.click();
	window.setTimeout(function(){ URL.revokeObjectURL(url); }, 600000);
}

function showMissingFiles(missing)
{
	var list = document.getElementById('player-missing-list');
	emptyNode(list);
	missing.forEach(function(name){
		var item = document.createElement('li');
		setNodeTextContents(item, name);
		list.appendChild(item);
	});
	document.getElementById('player-missing').hidden = missing.length === 0;
}

//EXPORTED VARIABLES


//EXPORTED FUNCTIONS


//END OF MODULE
Modules.complete('export_player');
