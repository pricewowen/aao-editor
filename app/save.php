<?php
/*
Ace Attorney Online - Save trial

*/

include('common_render.php');

if(isset($_POST['trial_id']) AND isset($_POST['trial_contents']))
{
	$trial_id = intval($_POST['trial_id']);
	$trial = TrialMetadataHandler::getHandlerFor($trial_id);

	if($trial != null AND $trial->canUserWriteContents(UserDataHandler::getCurrentUser()))
	{
		// User is authentified and can write on this trial
		
		// Check integrity of the trial contents
		$expected_length = isset($_POST['trial_contents_length']) ? intval($_POST['trial_contents_length']) : -1;
		$received_length = isset($_POST['trial_contents']) ? mb_strlen($_POST['trial_contents'], 'UTF-8') : -1;
		if($expected_length < 0 OR $received_length !== $expected_length)
		{
			// If lengths do not match, inform user of malformed request
			header('HTTP/1.1 400 Bad Request');
			// And echo debug information : relative lengths and last characters before break
			if($received_length >= 0)
			{
				$ten_last_received_chars = mb_substr($_POST['trial_contents'], $received_length - 10, 10, 'UTF-8');
			}
			else
			{
				$ten_last_received_chars = '';
			}
			echo 'Debug:' . $received_length . '/' . $expected_length . '|' . $ten_last_received_chars;
			exit;
		}
		
		try
		{
			// Create backup if needed and write file contents
			$trial->getNewAutoBackup();
			$trial->getTrialFile()->writeContents($_POST['trial_contents']);
			
			echo '1';
		}
		catch(Exception $e)
		{
			header('HTTP/1.1 500 Internal Server Error'); // Give out server error
			var_dump($e->getMessage());
			exit;
		}
	}
	else
	{
		header('HTTP/1.1 403 Forbidden'); // Forbid access to the page
		echo 'You don\'t have permission to edit this trial.';
		exit;
	}
}
else
{
	header('HTTP/1.1 400 Bad Request');
	echo 'No trial data received.';
}

?>
