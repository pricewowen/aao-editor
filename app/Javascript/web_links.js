"use strict";
/*
Ace Attorney Offline Editor - Check that custom files are online web links

*/

//MODULE DESCRIPTOR
Modules.load(new Object({
	name : 'web_links',
	dependencies : [],
	init : function() {}
}));

//INDEPENDENT INSTRUCTIONS


//EXPORTED VARIABLES


//EXPORTED FUNCTIONS

// Returns true if the address is a http(s) link to a website, rather than a file or server on this PC or home network
function isWebLink(address)
{
	if(!/^https?:\/\//i.test(address))
	{
		return false;
	}
	
	var host;
	try
	{
		host = new URL(address).hostname.toLowerCase().replace(/\.$/, '');
	}
	catch(e)
	{
		return false;
	}
	
	return host.indexOf('.') !== -1 // Also excludes localhost and IPv6 addresses
		&& !/\.(localhost|local|lan|home|internal)$/.test(host)
		&& !/^(0|10|127|169\.254|192\.168|172\.(1[6-9]|2\d|3[01]))\.[\d.]+$/.test(host);
}


//END OF MODULE
Modules.complete('web_links');
