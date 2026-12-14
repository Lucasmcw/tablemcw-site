/**
 * TableMCW contact forms: builds the Media form and the Artist form in Google Forms.
 *
 * How to run (one time, about 2 minutes, on a computer):
 * 1. Sign in to Google as lucas@tablemcw.com (not Allplay).
 * 2. Go to https://script.google.com and click "New project".
 * 3. Delete the sample code, paste this whole file in, and click Save.
 * 4. Pick "createContactForms" in the function menu at the top and click Run.
 * 5. Google asks for permission the first time. Click Review permissions,
 *    choose lucas@tablemcw.com, then Allow.
 * 6. When it finishes, open "Execution log" at the bottom. It shows two links
 *    that start with https://docs.google.com/forms/... Send those two links to Claude.
 *
 * Each form saves its answers to its own Google Sheet, and both forms and
 * both sheets go into the "TableMCW Website" Drive folder if it exists.
 */
function createContactForms() {
  var folder = findFolder_('TableMCW Website');

  // ---------- Media form (content creators) ----------
  var media = FormApp.create('TableMCW Media Request');
  media.setDescription(
    'Thanks for your interest in covering a TableMCW game! Fill out this form to ask for a review copy. ' +
    "I'll email you before sending anything to make sure the timing works for you. " +
    'If you post about one of our games, please tag @TableMCW and email lucas@tablemcw.com with a link so I can share it.'
  );
  text_(media, 'Name of channel', true);
  text_(media, 'Name of contact person', true);
  email_(media, 'Email');
  media.addCheckboxItem()
    .setTitle('Where do you actively post content?')
    .setChoiceValues(['YouTube', 'TikTok', 'Instagram', 'Podcast', 'Bluesky', 'X (Twitter)', 'Blog'])
    .showOtherOption(true)
    .setRequired(true);
  text_(media, 'Link to your main platform', true);
  text_(media, 'Number of followers or subscribers on your main platform', true);
  media.addMultipleChoiceItem()
    .setTitle('Have you posted about any TableMCW games before?')
    .setChoiceValues(['Yes', 'No'])
    .setRequired(true);
  media.addCheckboxItem()
    .setTitle('Which game are you most interested in covering?')
    .setChoiceValues(['Acres', 'Wondrous'])
    .showOtherOption(true)
    .setRequired(true);
  media.addSectionHeaderItem()
    .setTitle('Shipping address')
    .setHelpText('This is where a review copy would be mailed.');
  text_(media, 'Recipient name', true);
  text_(media, 'Address line 1', true);
  text_(media, 'Address line 2', false);
  text_(media, 'City', true);
  text_(media, 'State or province', true);
  text_(media, 'Postal code', true);
  text_(media, 'Country', true);
  text_(media, 'Phone number (for shipping)', true);
  media.addParagraphTextItem().setTitle("Anything else you'd like to share?").setRequired(false);
  finish_(media, 'TableMCW Media Request (Responses)', folder);

  // ---------- Artist form (artists and graphic designers) ----------
  var art = FormApp.create('TableMCW Artist Submission');
  art.setDescription(
    'Thanks for your interest in working on a TableMCW game! Fill out this form so I can keep track of you and your work. ' +
    "I look through portfolios whenever a new game needs art, but I get more requests than I can take on, so I can't reply to everyone."
  );
  text_(art, 'Name', true);
  email_(art, 'Email');
  text_(art, 'Link to your portfolio', true);
  art.addParagraphTextItem()
    .setTitle('Other games you have illustrated or worked on')
    .setHelpText("If you weren't the main illustrator, tell me what your role was.")
    .setRequired(false);
  art.addCheckboxItem()
    .setTitle('What kind of work are you interested in?')
    .setChoiceValues(['Illustration for a whole game', 'Box cover', 'Card art', 'Graphic design and layout', 'Icons and symbols'])
    .showOtherOption(true)
    .setRequired(false);
  art.addParagraphTextItem().setTitle("Anything else you'd like to share?").setRequired(false);
  finish_(art, 'TableMCW Artist Submission (Responses)', folder);
}

function text_(form, title, required) {
  form.addTextItem().setTitle(title).setRequired(required);
}

function email_(form, title) {
  form.addTextItem()
    .setTitle(title)
    .setRequired(true)
    .setValidation(FormApp.createTextValidation().requireTextIsEmail().setHelpText('Please enter a valid email address.').build());
}

function finish_(form, sheetName, folder) {
  // Anyone can fill it out, without signing in to Google.
  try { form.setRequireLogin(false); } catch (e) {}
  try { form.setPublished(true); } catch (e) {}
  form.setConfirmationMessage("Thanks! I'll be in touch.");

  var sheet = SpreadsheetApp.create(sheetName);
  form.setDestination(FormApp.DestinationType.SPREADSHEET, sheet.getId());

  if (folder) {
    DriveApp.getFileById(form.getId()).moveTo(folder);
    DriveApp.getFileById(sheet.getId()).moveTo(folder);
  }
  Logger.log(form.getTitle() + ': ' + form.getPublishedUrl());
}

function findFolder_(name) {
  var it = DriveApp.getFoldersByName(name);
  return it.hasNext() ? it.next() : null;
}
