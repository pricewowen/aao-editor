"use strict";
/*
Ace Attorney Offline Editor - Export page main module

*/

//MODULE DESCRIPTOR
Modules.load(new Object({
	name : 'export',
	dependencies : ['simple_page', 'events', 'language', 'nodes', 'web_links', 'case_files'],
	init : function() {
		var data_field = document.getElementById('export-data');
		if(!data_field)
		{
			return; // Nothing to export
		}
		
		Languages.setMainLanguage(user_language);
		Languages.requestFiles(['editor', 'offline'], function(){
			var trial = JSON.parse(data_field.value.substr(data_field.value.indexOf('\n') + 1));
			showExportWarnings(trial);
			
			registerEventHandler(document.getElementById('export-copy'), 'click', function(){
				copyExportData(data_field);
			}, false);
			registerEventHandler(document.getElementById('export-download'), 'click', function(){
				downloadExportData(data_field);
			}, false);
		});
	}
}));

//INDEPENDENT INSTRUCTIONS
function copyExportData(data_field)
{
	var status = document.getElementById('export-status');
	
	function done(success)
	{
		setNodeTextContents(status, l(success ? 'export_copied' : 'export_copy_failed'));
		if(!success)
		{
			data_field.focus();
			data_field.select();
		}
	}
	
	if(navigator.clipboard)
	{
		navigator.clipboard.writeText(data_field.value).then(done.bind(undefined, true), done.bind(undefined, false));
	}
	else
	{
		done(false);
	}
}

function downloadExportData(data_field)
{
	var url = URL.createObjectURL(new Blob([data_field.value], {type: 'text/plain;charset=utf-8'}));
	var link = document.createElement('a');
	link.href = url;
	link.download = data_field.getAttribute('data-file-name');
	link.click();
	window.setTimeout(function(){ URL.revokeObjectURL(url); }, 60000);
}

// Lists the custom files of a trial that other players could not load
function findUnreachableFiles(trial)
{
	var files = new Array();
	forEachTrialFile(trial, function(file){
		// Images and sounds written into the trial itself (data:) work everywhere.
		if(file.address !== null && !isWebLink(file.address) && !/^data:/i.test(file.address))
		{
			files.push(l('tab_' + file.tab) + (file.name ? ' / ' + file.name : '') + ': ' + file.address);
		}
	});
	return files;
}

// Lists the frames that jump to a chosen part of a series, by its number on this PC
function findPartJumps(trial)
{
	return getRows(trial, 'frames').filter(function(frame){
		return frame.action_name == 'GameOver'
			&& ((frame.action_parameters || {}).global || {}).action == 'val=2';
	}).map(function(frame){
		return frame.id;
	});
}

function showExportWarnings(trial)
{
	var files = findUnreachableFiles(trial);
	if(files.length > 0)
	{
		var list = document.getElementById('export-files-list');
		files.forEach(function(file){
			var item = document.createElement('li');
			setNodeTextContents(item, file);
			list.appendChild(item);
		});
		document.getElementById('export-files').hidden = false;
	}
	
	var jumps = findPartJumps(trial);
	if(jumps.length > 0)
	{
		setNodeTextContents(document.getElementById('export-jumps-list'), jumps.join(', '));
		document.getElementById('export-jumps').hidden = false;
	}
}

//EXPORTED VARIABLES


//EXPORTED FUNCTIONS


//END OF MODULE
Modules.complete('export');
