(function () {
  'use strict';

  var note = document.getElementById('calculation-note');
  var selector = document.getElementById('note-language');
  var status = document.getElementById('note-translation-status');
  var preferenceKey = 'calculationNoteLanguage';
  var languages = ['en', 'ur', 'hi'];
  var entries = Array.prototype.map.call(note.querySelectorAll('[data-en][data-ur][data-hi]'), function (element) {
    return {
      element: element,
      tokens: Array.prototype.map.call(element.children, function (child) { return child.cloneNode(true); })
    };
  });
  var storageAvailable = true;

  function renderEntry(entry, language) {
    var text = entry.element.getAttribute('data-' + language);
    var fragment = document.createDocumentFragment();
    var pattern = /\{(\d+)\}/g;
    var used = [];
    var position = 0;
    var match;

    while ((match = pattern.exec(text))) {
      var index = Number(match[1]);
      var original = entry.tokens[index];
      if (!original || used[index]) throw new Error('Invalid note translation placeholder.');
      used[index] = true;
      fragment.appendChild(document.createTextNode(text.slice(position, match.index)));
      var token = original.cloneNode(true);
      var translated = token.getAttribute('data-' + language);
      if (translated !== null) token.textContent = translated;
      token.setAttribute('dir', /^[\d.:]+x?$/i.test(token.textContent) ? 'ltr' : 'auto');
      fragment.appendChild(token);
      position = pattern.lastIndex;
    }
    if (entry.tokens.some(function (_, index) { return !used[index]; })) {
      throw new Error('A note translation is missing a highlighted value.');
    }
    fragment.appendChild(document.createTextNode(text.slice(position)));
    return fragment;
  }

  function selectLanguage(language, save) {
    if (languages.indexOf(language) === -1) language = 'en';
    try {
      var fragments = entries.map(function (entry) { return renderEntry(entry, language); });
      entries.forEach(function (entry, index) { entry.element.replaceChildren(fragments[index]); });
      note.lang = language;
      note.dir = language === 'ur' ? 'rtl' : 'ltr';
      selector.value = language;
      status.textContent = '';
    } catch (error) {
      console.error('Unable to display note translation:', error);
      selector.value = note.lang;
      status.textContent = 'Unable to display this translation.';
      return;
    }
    if (save) {
      try {
        localStorage.setItem(preferenceKey, language);
      } catch (error) {
        storageAvailable = false;
        console.warn('Could not save note language:', error);
      }
    }
    if (!storageAvailable) status.textContent = 'Language preference could not be saved.';
  }

  selector.addEventListener('change', function () { selectLanguage(selector.value, true); });
  document.addEventListener('click', function (event) {
    var country = event.target.closest('button[data-country]');
    if (country) {
      var language = country.dataset.country === 'PK' ? 'ur' : country.dataset.country === 'IN' ? 'hi' : 'en';
      selectLanguage(language, true);
    }
  });

  var saved;
  try {
    saved = localStorage.getItem(preferenceKey);
  } catch (error) {
    storageAvailable = false;
    console.warn('Could not read note language preference:', error);
  }
  if (saved === 'roman-ur') saved = 'ur';
  if (languages.indexOf(saved) === -1) {
    var locale = (navigator.language || 'en').toLowerCase().split('-');
    saved = locale.indexOf('pk') !== -1 || locale[0] === 'ur' ? 'ur'
      : locale.indexOf('in') !== -1 || locale[0] === 'hi' ? 'hi' : 'en';
  }
  selectLanguage(saved, false);
})();
