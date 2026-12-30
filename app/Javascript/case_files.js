"use strict";
/*
Ace Attorney Offline Editor - Read and write case files (.aaocase) and find the images and sounds they use

A .aaocase file is a zip made by AAO Offline Player. It holds the trial's data and a copy of
every image and sound. Its format is described in FORMAT.md in that program's source code.

*/

//MODULE DESCRIPTOR
Modules.load(new Object({
	name : 'case_files',
	dependencies : ['web_links'],
	init : function() {}
}));

//INDEPENDENT INSTRUCTIONS

// Folders and extensions of AAO's built-in files, by the kind of field that uses them
var BUILT_IN_FILES = {
	icon: ['images/chars/', '.png'],
	evidence: ['images/evidence/', '.png'],
	background: ['images/backgrounds/', '.jpg'],
	popup: ['images/popups/', '.gif'],
	music: ['music/', '.mp3'],
	sound: ['sounds/', '.mp3']
};
var UNKNOWN_ICON = 'images/chars/Inconnu.png';

// Where AAO's website keeps the same folders
var SITE_FOLDERS = {
	'images/chars/': 'Ressources/Images/persos/',
	'images/charsStill/': 'Ressources/Images/persosMuets/',
	'images/charsStartup/': 'Ressources/Images/persosStartup/',
	'images/evidence/': 'Ressources/Images/dossier/',
	'images/backgrounds/': 'Ressources/Images/cinematiques/',
	'images/defaultplaces/': 'Ressources/Images/lieux/',
	'images/popups/': 'Ressources/Images/persos/Cour/',
	'images/psycheLocks/': 'Ressources/Images/persos/Cour/psyche_locks/',
	'music/': 'Ressources/Musiques/',
	'sounds/': 'Ressources/Sons/'
};
var SITE_ADDRESSES = ['https://aaonline.fr/', 'http://aaonline.fr/', 'https://www.aaonline.fr/', 'http://www.aaonline.fr/'];

var crc_table = null;
function getCrc32(bytes)
{
	if(!crc_table)
	{
		crc_table = new Uint32Array(256);
		for(var n = 0; n < 256; n++)
		{
			var value = n;
			for(var k = 0; k < 8; k++)
			{
				value = value & 1 ? 0xEDB88320 ^ (value >>> 1) : value >>> 1;
			}
			crc_table[n] = value;
		}
	}
	
	var crc = 0xFFFFFFFF;
	for(var i = 0; i < bytes.length; i++)
	{
		crc = crc_table[(crc ^ bytes[i]) & 255] ^ (crc >>> 8);
	}
	return (crc ^ 0xFFFFFFFF) >>> 0;
}

function decodeAddress(address)
{
	try
	{
		return decodeURIComponent(address);
	}
	catch(e)
	{
		return address;
	}
}

//EXPORTED VARIABLES


//EXPORTED FUNCTIONS

/*
Reads the list of files in a zip. Only the parts that are needed are loaded, because case files can be very large.
Returns a promise for a Map of the entries by name.
*/
async function readZip(file)
{
	// The end record is in the last 22 bytes, or earlier if the zip has a comment
	var tail_start = Math.max(0, file.size - 22 - 65535);
	var tail = new DataView(await file.slice(tail_start).arrayBuffer());
	var end = tail.byteLength - 22;
	while(end >= 0 && tail.getUint32(end, true) !== 0x06054B50)
	{
		end--;
	}
	if(end < 0)
	{
		throw new Error('import_damaged');
	}
	
	var count = tail.getUint16(end + 10, true);
	var size = tail.getUint32(end + 12, true);
	var start = tail.getUint32(end + 16, true);
	if(count === 0xFFFF || start === 0xFFFFFFFF)
	{
		throw new Error('import_too_large'); // Zip64
	}
	
	var directory = new DataView(await file.slice(start, start + size).arrayBuffer());
	var decoder = new TextDecoder();
	var entries = new Map();
	for(var i = 0, pos = 0; i < count; i++)
	{
		if(pos + 46 > directory.byteLength || directory.getUint32(pos, true) !== 0x02014B50)
		{
			throw new Error('import_damaged');
		}
		var name_length = directory.getUint16(pos + 28, true);
		var name = decoder.decode(new Uint8Array(directory.buffer, pos + 46, name_length)).replace(/\\/g, '/');
		if(!/\/$/.test(name))
		{
			entries.set(name, {
				file: file,
				name: name,
				method: directory.getUint16(pos + 10, true),
				crc: directory.getUint32(pos + 16, true),
				compressed_size: directory.getUint32(pos + 20, true),
				size: directory.getUint32(pos + 24, true),
				offset: directory.getUint32(pos + 42, true)
			});
		}
		pos += 46 + name_length + directory.getUint16(pos + 30, true) + directory.getUint16(pos + 32, true);
	}
	return entries;
}

// Returns a promise for the contents of a zip entry, as bytes
async function readZipEntry(entry)
{
	var header = new DataView(await entry.file.slice(entry.offset, entry.offset + 30).arrayBuffer());
	if(header.byteLength < 30 || header.getUint32(0, true) !== 0x04034B50)
	{
		throw new Error('import_damaged');
	}
	var start = entry.offset + 30 + header.getUint16(26, true) + header.getUint16(28, true);
	var contents = entry.file.slice(start, start + entry.compressed_size);
	if(entry.method === 8)
	{
		contents = new Response(contents.stream().pipeThrough(new DecompressionStream('deflate-raw')));
	}
	else if(entry.method !== 0)
	{
		throw new Error('import_damaged');
	}
	
	var bytes;
	try
	{
		bytes = new Uint8Array(await contents.arrayBuffer());
	}
	catch(e)
	{
		throw new Error('import_damaged');
	}
	if(bytes.length !== entry.size || getCrc32(bytes) !== entry.crc)
	{
		throw new Error('import_damaged');
	}
	return bytes;
}

async function readZipJson(entry)
{
	return JSON.parse(new TextDecoder().decode(await readZipEntry(entry)));
}

/*
Collects files into a zip, without compressing them: images and sounds are compressed already.
*/
function createZipWriter()
{
	var encoder = new TextEncoder();
	var parts = new Array();
	var directory = new Array();
	var names = new Set();
	var offset = 0;
	
	function getHeader(entry, in_directory)
	{
		var start = in_directory ? 46 : 30;
		var bytes = new Uint8Array(start + entry.name.length);
		var view = new DataView(bytes.buffer);
		view.setUint32(0, in_directory ? 0x02014B50 : 0x04034B50, true);
		var pos = in_directory ? 6 : 4;
		if(in_directory)
		{
			view.setUint16(4, 20, true);
			view.setUint32(42, entry.offset, true);
		}
		view.setUint16(pos, 20, true); // Version needed
		view.setUint16(pos + 2, 0x0800, true); // Names are in UTF-8
		view.setUint16(pos + 8, 0x21, true); // 1 January 1980
		view.setUint32(pos + 10, entry.crc, true);
		view.setUint32(pos + 14, entry.size, true);
		view.setUint32(pos + 18, entry.size, true);
		view.setUint16(pos + 22, entry.name.length, true);
		bytes.set(entry.name, start);
		return bytes;
	}
	
	return {
		has: function(name)
		{
			return names.has(name);
		},
		add: function(name, contents)
		{
			var bytes = typeof contents == 'string' ? encoder.encode(contents) : contents;
			var entry = {name: encoder.encode(name), crc: getCrc32(bytes), size: bytes.length, offset: offset};
			var header = getHeader(entry, false);
			names.add(name);
			directory.push(entry);
			parts.push(header, new Blob([bytes])); // A Blob can be kept on disk by the browser
			offset += header.length + bytes.length;
			if(offset > 0xFFFF0000 || directory.length > 65000)
			{
				throw new Error('player_too_large');
			}
		},
		finish: function()
		{
			var headers = directory.map(function(entry){ return getHeader(entry, true); });
			var size = headers.reduce(function(total, header){ return total + header.length; }, 0);
			var end = new DataView(new ArrayBuffer(22));
			end.setUint32(0, 0x06054B50, true);
			end.setUint16(8, directory.length, true);
			end.setUint16(10, directory.length, true);
			end.setUint32(12, size, true);
			end.setUint32(16, offset, true);
			return new Blob(parts.concat(headers, end), {type: 'application/zip'});
		}
	};
}

// Rows of a trial data table, without the placeholder at index 0
function getRows(trial, table)
{
	return (Array.isArray(trial[table]) ? trial[table] : []).filter(function(row){ return row && typeof row == 'object'; });
}

/*
Calls the callback for each image and sound chosen in a trial, with an object:
 - tab, name: where it is in the editor
 - kind: icon, evidence, background, popup, music, sound or other. Only "other" cannot use built-in files.
 - address: link of a custom file, or null for a built-in one
 - built_in: path of a built-in file, such as images/evidence/Badge.png, or null for a custom one
 - setAddress(address), setBuiltIn(path): change it. setBuiltIn returns false if the field cannot use that file.
*/
function forEachTrialFile(trial, callback)
{
	function visit(tab, name, kind, object, field, external_field)
	{
		var value = object[field];
		if(typeof value != 'string' || value === '')
		{
			return;
		}
		
		var folder = BUILT_IN_FILES[kind];
		var is_custom = external_field ? !!object[external_field] : true;
		callback({
			tab: tab,
			name: name,
			kind: kind,
			address: is_custom ? value : null,
			built_in: is_custom ? null : getBuiltInPath(kind, value),
			setAddress: function(address)
			{
				object[field] = address;
				if(external_field)
				{
					object[external_field] = true;
				}
			},
			setBuiltIn: function(path)
			{
				if(kind == 'icon')
				{
					// A character without an icon of its own shows the one of its base
					if(path !== folder[0] + (object.base || 'Inconnu') + folder[1])
					{
						return false;
					}
					object[field] = '';
					return true;
				}
				if(kind == 'evidence' && path === UNKNOWN_ICON)
				{
					object[field] = '';
				}
				else if(folder && path.indexOf(folder[0]) === 0 && path.substr(-folder[1].length) === folder[1])
				{
					object[field] = path.slice(folder[0].length, -folder[1].length);
				}
				else if(kind == 'background' && path.indexOf(folder[0]) === 0 && /\.gif$/.test(path))
				{
					object[field] = path.substr(folder[0].length);
				}
				else
				{
					return false;
				}
				object[external_field] = false;
				return true;
			}
		});
	}
	
	getRows(trial, 'profiles').forEach(function(profile){
		var name = profile.short_name || profile.long_name;
		visit('profiles', name, 'icon', profile, 'icon');
		(profile.custom_sprites || []).forEach(function(sprite){
			visit('profiles', name, 'other', sprite, 'talking');
			visit('profiles', name, 'other', sprite, 'still');
			visit('profiles', name, 'other', sprite, 'startup');
		});
	});
	
	getRows(trial, 'evidence').forEach(function(evidence){
		visit('evidence', evidence.name, 'evidence', evidence, 'icon', 'icon_external');
		(evidence.check_button_data || []).forEach(function(page){
			if(page.type != 'text')
			{
				visit('evidence', evidence.name, 'other', page, 'content');
			}
		});
	});
	
	getRows(trial, 'places').forEach(function(place){
		if(place.background)
		{
			visit('places', place.name, 'background', place.background, 'image', 'external');
		}
		(place.background_objects || []).concat(place.foreground_objects || []).forEach(function(object){
			visit('places', place.name, 'other', object, 'image');
		});
	});
	
	[['popups', 'popup'], ['music', 'music'], ['sounds', 'sound']].forEach(function(table){
		getRows(trial, table[0]).forEach(function(row){
			visit(table[0], row.name, table[1], row, 'path', 'external');
		});
	});
	
	// Pictures used directly by an action. A plain number is a place, and an expression cannot be checked.
	getRows(trial, 'frames').forEach(function(frame){
		var parameters = (frame.action_parameters || {}).global || {};
		if(typeof parameters.background == 'string' && /^val=./.test(parameters.background) && !/^val=-?\d+$/.test(parameters.background))
		{
			callback({
				tab: 'frames',
				name: frame.id,
				kind: 'other',
				address: parameters.background.substr(4),
				built_in: null,
				setAddress: function(address){ parameters.background = 'val=' + address; },
				setBuiltIn: function(){ return false; }
			});
		}
	});
}

// Path of a built-in file from the name used in trial data
function getBuiltInPath(kind, name)
{
	var folder = BUILT_IN_FILES[kind];
	return folder[0] + name + (kind == 'background' && /\.gif$/.test(name) ? '' : folder[1]);
}

// Address of a built-in file in this editor
function getBuiltInUrl(path)
{
	var folder = path.substr(0, path.indexOf('/') + 1);
	var setting = {'images/': 'picture_dir', 'music/': 'music_dir', 'sounds/': 'sounds_dir', 'voices/': 'voices_dir'}[folder];
	return cfg[setting] + path.substr(folder.length);
}

/*
Fingerprint of a web address, as aaoffline writes it at the end of its file names.
It is the default hash of the Rust language: SipHash-1-3 with a key of zero.
*/
function getAddressFingerprint(address)
{
	var text = new TextEncoder().encode(address);
	var length = text.length + 1;
	var bytes = new Uint8Array((length >> 3) * 8 + 8);
	bytes.set(text);
	bytes[text.length] = 0xFF;
	bytes[bytes.length - 1] = length & 255;
	var words = new DataView(bytes.buffer);
	
	// Four 64-bit numbers, each as a high and a low half
	var ah = 0x736F6D65, al = 0x70736575, bh = 0x646F7261, bl = 0x6E646F6D;
	var ch = 0x6C796765, cl = 0x6E657261, dh = 0x74656462, dl = 0x79746573;
	
	function mix()
	{
		var sum, half;
		sum = (al >>> 0) + (bl >>> 0); ah = (ah + bh + (sum > 0xFFFFFFFF ? 1 : 0)) | 0; al = sum | 0;
		half = (bl << 13) | (bh >>> 19); bh = (bh << 13) | (bl >>> 19); bl = half ^ al; bh ^= ah;
		half = al; al = ah; ah = half;
		sum = (cl >>> 0) + (dl >>> 0); ch = (ch + dh + (sum > 0xFFFFFFFF ? 1 : 0)) | 0; cl = sum | 0;
		half = (dl << 16) | (dh >>> 16); dh = (dh << 16) | (dl >>> 16); dl = half ^ cl; dh ^= ch;
		sum = (al >>> 0) + (dl >>> 0); ah = (ah + dh + (sum > 0xFFFFFFFF ? 1 : 0)) | 0; al = sum | 0;
		half = (dl << 21) | (dh >>> 11); dh = (dh << 21) | (dl >>> 11); dl = half ^ al; dh ^= ah;
		sum = (cl >>> 0) + (bl >>> 0); ch = (ch + bh + (sum > 0xFFFFFFFF ? 1 : 0)) | 0; cl = sum | 0;
		half = (bl << 17) | (bh >>> 15); bh = (bh << 17) | (bl >>> 15); bl = half ^ cl; bh ^= ch;
		half = cl; cl = ch; ch = half;
	}
	
	for(var i = 0; i < bytes.length; i += 8)
	{
		var low = words.getUint32(i, true), high = words.getUint32(i + 4, true);
		dl ^= low; dh ^= high;
		mix();
		al ^= low; ah ^= high;
	}
	cl ^= 0xFF;
	mix(); mix(); mix();
	
	return ((BigInt((ah ^ bh ^ ch ^ dh) >>> 0) << BigInt(32)) | BigInt((al ^ bl ^ cl ^ dl) >>> 0)).toString();
}

/*
Creates a function that finds where a file came from, from its original address or its name in the case file.
built_in_files is the list of AAO's built-in files on this PC.
The function returns {address, built_in}, or null if the address cannot be found. built_in is null for other websites.
*/
function createOriginFinder(built_in_files)
{
	var built_in = new Map();
	built_in_files.forEach(function(path){
		for(var folder in SITE_FOLDERS)
		{
			if(path.indexOf(folder) === 0)
			{
				var site_path = SITE_FOLDERS[folder] + path.substr(folder.length);
				new Set([encodeURI(site_path), site_path]).forEach(function(address){
					SITE_ADDRESSES.forEach(function(site){
						built_in.set(getAddressFingerprint(site + address), {address: site + encodeURI(site_path), built_in: path});
					});
				});
			}
		}
	});
	
	// Imgur names are case sensitive, but were saved in lower case. Try each variant until the fingerprint matches.
	function findImgurAddress(name, extension, fingerprint)
	{
		var letters = new Array();
		for(var i = 0; i < name.length; i++)
		{
			if(/[a-z]/.test(name[i]))
			{
				letters.push(i);
			}
		}
		var sites = ['https://i.imgur.com/', 'http://i.imgur.com/', 'https://imgur.com/', 'http://imgur.com/', 'https://www.imgur.com/', 'http://www.imgur.com/'];
		var extensions = Array.from(new Set([extension, 'png', 'gif', 'jpg', 'jpeg', 'mp3']));
		
		for(var s = 0; s < sites.length; s++)
		{
			for(var e = 0; e < extensions.length; e++)
			{
				for(var variant = 0; variant < 1 << letters.length; variant++)
				{
					var characters = name.split('');
					letters.forEach(function(position, bit){
						if(variant >> bit & 1)
						{
							characters[position] = characters[position].toUpperCase();
						}
					});
					var address = sites[s] + characters.join('') + '.' + extensions[e];
					if(getAddressFingerprint(address) === fingerprint)
					{
						return address;
					}
				}
			}
		}
		return null;
	}
	
	var known = new Map();
	return function(name)
	{
		if(!known.has(name))
		{
			var origin = null;
			var parts = /([^\/]*)-(\d{10,20})\.(\w+)$/.exec(name);
			if(/^https?:/i.test(name))
			{
				origin = built_in.get(getAddressFingerprint(name)) || (isWebLink(name) ? {address: name, built_in: null} : null);
			}
			else if(parts)
			{
				origin = built_in.get(parts[2]) || null;
				if(!origin && /^[a-z0-9]{5}([a-z0-9]{2})?$/.test(parts[1]))
				{
					var address = findImgurAddress(parts[1], parts[3], parts[2]);
					origin = address ? {address: address, built_in: null} : null;
				}
			}
			known.set(name, origin);
		}
		return known.get(name);
	};
}


//END OF MODULE
Modules.complete('case_files');
