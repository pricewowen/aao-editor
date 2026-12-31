"use strict";
/*
Ace Attorney Offline Editor - Import page main module

*/

//MODULE DESCRIPTOR
Modules.load(new Object({
	name : 'import',
	dependencies : ['simple_page', 'events', 'language', 'nodes', 'web_links', 'case_files'],
	init : function() {
		Languages.setMainLanguage(user_language);
		Languages.requestFiles(['editor', 'offline'], function(){
			var button = document.getElementById('import-start');
			var input = document.getElementById('import-file');
			var browse = document.getElementById('import-browse');
			var picker = document.getElementById('import-picker');
			
			// The browser's own file picker is hidden, so show its file here
			function showFileName()
			{
				setNodeTextContents(document.getElementById('import-file-name'), input.files.length ? input.files[0].name : l('import_no_file'));
			}
			registerEventHandler(input, 'change', showFileName, false);
			registerEventHandler(browse, 'click', function(){
				input.click();
			}, false);
			
			// A file can also be dropped on it
			registerEventHandler(picker, 'dragover', function(e){
				e.preventDefault();
			}, false);
			registerEventHandler(picker, 'drop', function(e){
				e.preventDefault();
				if(!input.disabled && e.dataTransfer.files.length === 1)
				{
					input.files = e.dataTransfer.files;
					showFileName();
				}
			}, false);
			showFileName();
			
			registerEventHandler(button, 'click', function(){
				if(input.files.length === 0)
				{
					input.click(); // Choose a file first
					return;
				}
				
				input.disabled = browse.disabled = button.disabled = true;
				document.getElementById('import-result').hidden = true;
				window.addEventListener('beforeunload', warnBeforeLeaving);
				importFile(input.files[0]).then(showImportResult, showImportError).then(function(){
					window.removeEventListener('beforeunload', warnBeforeLeaving);
					input.disabled = browse.disabled = button.disabled = false;
				});
			}, false);
			
			browse.disabled = button.disabled = false;
		});
	}
}));

//INDEPENDENT INSTRUCTIONS
function warnBeforeLeaving(e)
{
	e.preventDefault();
	e.returnValue = '';
}

function setImportStatus(text, is_error)
{
	var status = document.getElementById('import-status');
	toggleClass(status, 'error', !!is_error);
	setNodeTextContents(status, text);
}

function fillText(key, values)
{
	return l(key).replace(/<(\w+)>/g, function(tag, name){ return name in values ? values[name] : tag; });
}

// Sends a request to the import page. Returns a promise for its JSON answer.
async function requestImport(action, parameters, body)
{
	var url = 'import.php?action=' + action;
	for(var name in parameters)
	{
		url += '&' + name + '=' + encodeURIComponent(parameters[name]);
	}
	var response = await fetch(url, {
		method: 'POST',
		headers: {'Content-Type': 'application/octet-stream'}, // Stops PHP from reading the body as a form
		body: body || ''
	});
	var answer = await response.json().catch(function(){ return null; });
	if(!response.ok || !answer)
	{
		throw new Error(answer && answer.error || 'import_failed');
	}
	return answer;
}

/*
Reads a file saved by this editor or copied from the website: a line with the format, then the trial data.
*/
function readTrialText(text, file_name)
{
	text = text.replace(/^\uFEFF/, '');
	var header = /^\/\/Definition\/\/(\w+)\s*\n/.exec(text);
	if(header && header[1] !== 'Def6')
	{
		throw new Error('import_old_format');
	}
	
	var trial;
	try
	{
		trial = JSON.parse(header ? text.substr(header[0].length) : text);
	}
	catch(e)
	{
		throw new Error('import_not_case');
	}
	
	// Files kept when a trial is deleted end with its date and code
	var title = file_name.replace(/\.[^.]*$/, '').replace(/_?\d{10}_[0-9a-f]{32}$/, '');
	if(title.indexOf(' ') === -1)
	{
		title = title.replace(/-+/g, ' '); // This editor's file names have hyphens for spaces
	}
	return {
		parts: [{id: null, title: title, author: '', language: '', trial: trial}],
		series: []
	};
}

/*
Reads a .aaocase file: one trial, a series, or a collection of both.
*/
async function readCase(entries)
{
	async function readJson(name)
	{
		if(!entries.has(name))
		{
			return null;
		}
		try
		{
			return await readZipJson(entries.get(name));
		}
		catch(e)
		{
			throw new Error('import_damaged');
		}
	}
	
	var parts = new Array();
	var list = new Array();
	var names = Array.from(entries.keys());
	for(var i = 0; i < names.length; i++)
	{
		var folder = /^(\d+\/)?trial_data\.json$/.exec(names[i]);
		if(folder)
		{
			folder = folder[1] || '';
			var manifest = await readJson(folder + 'manifest.json') || {};
			var info = await readJson(folder + 'trial_info.json') || {};
			var sequence = manifest.sequence || info.sequence;
			parts.push({
				id: parseInt(folder || manifest.case_id || info.id),
				folder: folder,
				title: String(manifest.title || info.title || ''),
				author: String(manifest.author || info.author || ''),
				language: String(manifest.language || info.language || ''),
				sequence: sequence && sequence.title && Array.isArray(sequence.list) ? sequence : null,
				asset_map: manifest.asset_map || {},
				trial: await readJson(names[i])
			});
		}
	}
	if(parts.length === 0)
	{
		throw new Error('import_not_case');
	}
	
	// Parts in the order of the collection, and of each series
	var root = await readJson('sequence.json');
	if(root && root.title && Array.isArray(root.list))
	{
		parts.forEach(function(part){ part.sequence = part.sequence || root; });
	}
	var series = new Map();
	parts.forEach(function(part){
		if(part.sequence)
		{
			if(!series.has(part.sequence.title))
			{
				series.set(part.sequence.title, {title: String(part.sequence.title), list: part.sequence.list, parts: []});
			}
			series.get(part.sequence.title).parts.push(part);
		}
	});
	series.forEach(function(one){
		var order = one.list.map(function(item){ return parseInt(item.id); });
		one.parts.sort(function(a, b){ return order.indexOf(a.id) - order.indexOf(b.id); });
		one.parts.forEach(function(part){ part.language = one.parts[0].language; }); // A series has one language
	});
	
	var collection = await readJson('collection.json');
	if(collection && Array.isArray(collection.items))
	{
		collection.items.forEach(function(item){
			if(item.type == 'sequence' && series.has(item.title))
			{
				list = list.concat(series.get(item.title).parts);
			}
			else if(item.type == 'case')
			{
				list = list.concat(parts.filter(function(part){ return part.id === item.case_id; }));
			}
		});
	}
	else
	{
		series.forEach(function(one){ list = list.concat(one.parts); });
	}
	
	return {
		parts: Array.from(new Set(list.concat(parts))),
		// One part on its own, exported without the others, is not a series
		series: Array.from(series.values()).filter(function(one){ return one.parts.length > 1; })
	};
}

/*
Points every image and sound of a case back to where it came from. For each one, in this order:
 1. AAO's built-in file, where the field can use one.
 2. Its original web address.
 3. The copy in the case file, which is then kept on this PC.
kept collects the zip entries to keep, with their new names.
Returns the number of files of each sort, and the ones that are missing.
*/
function restoreAddresses(part, entries, built_in_files, find_origin, kept, folder)
{
	var available = new Set(built_in_files);
	
	// The case file lists original names with the copy made for each
	var original_names = new Map();
	for(var original in part.asset_map)
	{
		var copy = part.asset_map[original];
		var address = /^defaults\//.test(copy) ? copy : 'case/' + part.id + '/' + copy;
		if(!original_names.has(address))
		{
			original_names.set(address, []);
		}
		original_names.get(address).push(original);
	}
	
	function findEntry(address)
	{
		var name = address;
		if(/^case\/\d+\//.test(name))
		{
			// Parts of a series can use each other's files
			var id = parseInt(name.substr(5));
			name = (id === part.id ? part.folder : id + '/') + name.replace(/^case\/\d+\//, '');
		}
		else if(/^assets\//.test(name))
		{
			name = part.folder + name;
		}
		return entries.get(name) || entries.get(decodeAddress(name)) || null;
	}
	
	function resolve(address)
	{
		var origin = null;
		(original_names.get(address) || []).concat(address).some(function(name){
			origin = find_origin(name);
			return origin;
		});
		
		var built_in = origin ? origin.built_in : null;
		var folders = /^defaults\/((images|music|sounds)\/.+)$/.exec(address);
		if(!built_in && folders)
		{
			built_in = [folders[1], decodeAddress(folders[1])].find(function(path){ return available.has(path); }) || null;
		}
		return {address: origin && !origin.built_in ? origin.address : null, site_address: origin ? origin.address : null, built_in: built_in, entry: findEntry(address)};
	}
	
	function keep(entry)
	{
		if(!kept.has(entry))
		{
			var name = entry.name.replace(/^.*\//, '').replace(/[^A-Za-z0-9._-]+/g, '-').replace(/^[.-]+/, '').substr(-100) || 'file';
			var used = kept.names = kept.names || new Set();
			var unique = name;
			for(var i = 2; used.has(unique.toLowerCase()); i++)
			{
				unique = name.replace(/(\.\w+)?$/, function(extension){ return '-' + i + extension; });
			}
			used.add(unique.toLowerCase());
			kept.set(entry, folder + unique);
		}
		return kept.get(entry);
	}
	
	var seen = {web: new Set(), built_in: new Set(), kept: new Set()};
	var missing = new Array();
	forEachTrialFile(part.trial, function(file){
		var address = file.address;
		if(address === null || /^data:/i.test(address) || !/^(https?:\/\/|case\/\d+\/|defaults\/|assets\/)/i.test(address))
		{
			return;
		}
		
		var found = resolve(address);
		if(found.built_in && file.setBuiltIn(found.built_in))
		{
			seen.built_in.add(address);
		}
		else if(/^https?:/i.test(address))
		{
			seen.web.add(address);
		}
		else if(found.address)
		{
			file.setAddress(found.address);
			seen.web.add(address);
		}
		else if(found.entry && isImportable(found.entry.name))
		{
			file.setAddress(keep(found.entry));
			seen.kept.add(address);
		}
		else if(found.site_address)
		{
			file.setAddress(found.site_address);
			seen.web.add(address);
		}
		else
		{
			missing.push(l('tab_' + file.tab) + (file.name ? ' / ' + file.name : '') + ': ' + address.replace(/^.*\//, ''));
		}
	});
	
	return {web: seen.web.size, built_in: seen.built_in.size, kept: seen.kept.size, missing: missing};
}

// Types of files that the editor can serve from this PC. Same list as in local/import.php.
function isImportable(name)
{
	return /\.(gif|png|jpe?g|webp|bmp|svg|mp3|wav|ogg|opus|m4a)$/i.test(name);
}

// Points jumps between the parts of a series to their new numbers. Returns the frames that jump outside of the file.
function renumberParts(trial, new_ids)
{
	var unknown = new Array();
	getRows(trial, 'frames').forEach(function(frame){
		var parameters = (frame.action_parameters || {}).global || {};
		var target = /^val=(\d+)$/.exec(parameters.target_part);
		if(frame.action_name != 'GameOver' || !target)
		{
			return;
		}
		if(new_ids.has(parseInt(target[1])))
		{
			parameters.target_part = 'val=' + new_ids.get(parseInt(target[1]));
		}
		else if(parameters.action == 'val=2')
		{
			unknown.push(frame.id);
		}
	});
	return unknown;
}

async function importFile(file)
{
	setImportStatus(l('import_reading'));
	
	var is_zip = (await file.slice(0, 2).text()) === 'PK';
	if(!is_zip && file.size > 200 * 1024 * 1024)
	{
		throw new Error('import_not_case');
	}
	var entries = is_zip ? await readZip(file) : new Map();
	var contents = is_zip ? await readCase(entries) : readTrialText(await file.text(), file.name);
	contents.parts.forEach(function(part){
		if(!part.trial || !Array.isArray(part.trial.frames))
		{
			throw new Error('import_not_case');
		}
	});
	
	// From here, whatever was already added is removed again if anything fails
	var session = await requestImport('start');
	try
	{
		var kept = new Map();
		if(is_zip)
		{
			setImportStatus(l('import_links'));
			await new Promise(function(resolve){ window.setTimeout(resolve, 50); }); // Let the message appear
			var find_origin = createOriginFinder(session.built_in_files);
			contents.parts.forEach(function(part){
				part.files = restoreAddresses(part, entries, session.built_in_files, find_origin, kept, 'files/' + session.token + '/');
			});
			
			var done = 0;
			for(var pair of kept)
			{
				setImportStatus(fillText('import_copying', {done: ++done, total: kept.size}));
				await requestImport('file', {token: session.token, name: pair[1].replace(/^.*\//, '')}, await readZipEntry(pair[0]));
			}
		}
		
		var new_ids = new Map();
		for(var i = 0; i < contents.parts.length; i++)
		{
			var part = contents.parts[i];
			setImportStatus(fillText('import_adding', {done: i + 1, total: contents.parts.length}));
			var created = await requestImport('create', {token: session.token, title: part.title, author: part.author, language: part.language});
			part.new_id = created.id;
			part.title = created.title;
			if(part.id)
			{
				new_ids.set(part.id, created.id);
			}
		}
		for(var i = 0; i < contents.parts.length; i++)
		{
			var part = contents.parts[i];
			part.jumps = is_zip ? renumberParts(part.trial, new_ids) : [];
			await requestImport('save', {token: session.token, trial_id: part.new_id}, '//Definition//Def6\n' + JSON.stringify(part.trial));
		}
		for(var i = 0; i < contents.series.length; i++)
		{
			var one = contents.series[i];
			one.title = (await requestImport('series', {
				token: session.token,
				title: one.title,
				trial_ids: one.parts.map(function(part){ return part.new_id; }).join(',')
			})).title;
		}
		await requestImport('finish', {token: session.token});
	}
	catch(e)
	{
		await requestImport('undo', {token: session.token}).catch(function(){});
		throw e;
	}
	
	return contents;
}

function showImportError(error)
{
	// Errors from this page are named after their text. Others are unexpected, so show what they say.
	setImportStatus(/^import_\w+$/.test(error.message) ? l(error.message) : l('import_failed') + ' (' + error.message + ')', true);
}

function showImportResult(contents)
{
	setImportStatus(l('import_done'));
	
	var list = document.getElementById('import-trials');
	emptyNode(list);
	
	function addItem(parent, text, link)
	{
		var item = document.createElement('li');
		var target = item;
		if(link)
		{
			target = document.createElement('a');
			target.href = link;
			item.appendChild(target);
		}
		setNodeTextContents(target, text);
		parent.appendChild(item);
		return item;
	}
	
	contents.parts.forEach(function(part){
		var item = addItem(list, part.title, 'manager.php?edit_trial_id=' + part.new_id);
		var details = document.createElement('ul');
		if(part.files)
		{
			['web', 'built_in', 'kept'].forEach(function(sort){
				if(part.files[sort] > 0)
				{
					addItem(details, fillText('import_files_' + sort, {count: part.files[sort]}));
				}
			});
			if(part.files.missing.length > 0)
			{
				addItem(details, l('import_files_missing') + ' ' + part.files.missing.join(', '));
			}
		}
		if(part.jumps.length > 0)
		{
			addItem(details, l('import_jumps') + ' ' + part.jumps.join(', '));
		}
		if(details.firstChild)
		{
			item.appendChild(details);
		}
	});
	
	document.getElementById('import-kept').hidden = !contents.parts.some(function(part){ return part.files && part.files.kept > 0; });
	document.getElementById('import-result').hidden = false;
}

//EXPORTED VARIABLES


//EXPORTED FUNCTIONS


//END OF MODULE
Modules.complete('import');
