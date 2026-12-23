(function (root, factory) {
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.CommonMinutes = api;
}(typeof window === 'undefined' ? this : window, function () {
  'use strict';

  function previousDate(date, days) {
    var value = new Date(date + 'T00:00:00Z');
    value.setUTCDate(value.getUTCDate() - days);
    return value.toISOString().slice(0, 10);
  }

  function matchingRounds(rounds, minute) {
    return rounds.filter(function (round) {
      return round.timePK.slice(3, 5) === minute;
    }).sort(function (a, b) { return a.instant - b.instant; });
  }

  function summarize(rounds) {
    var values = rounds.map(function (round) { return round.multiplier; });
    var pink = values.filter(function (value) { return value >= 10; }).length;
    return {
      total: values.length,
      pink: pink,
      below10: values.length - pink,
      max: values.length ? Math.max.apply(null, values) : null,
      min: values.length ? Math.min.apply(null, values) : null
    };
  }

  function color(value) {
    if (value >= 100) return 'gold';
    if (value >= 10) return 'pink';
    if (value >= 2) return 'purple';
    return 'blue';
  }

  function formatTime(time) {
    var parts = time.split(':');
    var hour = Number(parts[0]);
    return String(hour % 12 || 12).padStart(2, '0') + ':' + parts[1] + ':' + parts[2] + (hour < 12 ? ' AM' : ' PM');
  }

  function formatValue(value) {
    return value === null ? '—' : value.toFixed(2) + 'x';
  }

  function rowsMarkup(rounds) {
    if (!rounds.length) return '<p class="cm-empty">No rounds found for this minute.</p>';
    return '<ul class="cm-rounds">' + rounds.map(function (round) {
      return '<li><time>' + formatTime(round.timePK) + '</time><strong class="cm-' + color(round.multiplier) + '">'
        + formatValue(round.multiplier) + '</strong></li>';
    }).join('') + '</ul>';
  }

  function summaryMarkup(rounds) {
    var summary = summarize(rounds);
    return '<dl class="cm-summary">'
      + '<div><dt>Total rounds</dt><dd>' + summary.total + '</dd></div>'
      + '<div><dt>Pink / gold (10x+)</dt><dd>' + summary.pink + '</dd></div>'
      + '<div><dt>Below 10x (blue + purple)</dt><dd>' + summary.below10 + '</dd></div>'
      + '<div><dt>Biggest</dt><dd>' + formatValue(summary.max) + '</dd></div>'
      + '<div><dt>Smallest</dt><dd>' + formatValue(summary.min) + '</dd></div></dl>';
  }

  function init(options) {
    var button = document.getElementById('common-minutes-button');
    var panel = document.getElementById('common-minutes-panel');
    var roundsPanel = document.getElementById('rounds-panel');
    var minuteOptions = Array.from({ length: 60 }, function (_, index) {
      var value = String(index).padStart(2, '0');
      return '<option value="' + value + '">' + value + '</option>';
    }).join('');
    panel.innerHTML = '<div class="cm-header"><h2>Common Minutes Recovery</h2>'
      + '<button type="button" class="cm-close">Back to All Rounds</button></div>'
      + '<p>All matching rounds, in Pakistan time. Past results do not predict future outcomes.</p>'
      + '<p><span class="cm-blue">Blue: 1–1.99x</span> · <span class="cm-purple">Purple: 2–9.99x</span> · '
      + '<span class="cm-pink">Pink: 10–99.99x</span> · <span class="cm-gold">Gold: 100x+</span></p>'
      + '<div class="cm-controls"><label>Date<input type="date" class="cm-date"></label>'
      + '<label>Minute<select class="cm-minute">' + minuteOptions + '</select></label>'
      + '<label>Compare minute 2<select class="cm-compare"><option value="">None</option>' + minuteOptions + '</select></label>'
      + '<label>Compare minute 3<select class="cm-compare"><option value="">None</option>' + minuteOptions + '</select></label>'
      + '<button type="button" class="cm-refresh">Refresh</button></div>'
      + '<p class="cm-status" role="status" aria-live="polite"></p><div class="cm-results"></div>';

    var dateInput = panel.querySelector('.cm-date');
    var minuteInput = panel.querySelector('.cm-minute');
    var compareInputs = Array.from(panel.querySelectorAll('.cm-compare'));
    var status = panel.querySelector('.cm-status');
    var results = panel.querySelector('.cm-results');
    var requestId = 0;
    var days = null;
    minuteInput.value = options.currentMinute();

    function render() {
      if (!days) return;
      var minutes = [minuteInput.value].concat(compareInputs.map(function (input) { return input.value; }))
        .filter(function (value) { return value !== ''; });
      if (new Set(minutes).size !== minutes.length) {
        status.textContent = 'Choose different minutes to compare.';
        results.innerHTML = '';
        return;
      }
      var failures = days.filter(function (day) { return day.error; });
      var loading = days.some(function (day) { return day.loading; });
      var expandedMinutes = Array.from(results.querySelectorAll('.cm-minute-result'))
        .filter(function (article) { return article.querySelector('details').open; })
        .map(function (article) { return article.getAttribute('data-minute'); });
      status.textContent = failures.length
        ? 'Could not load ' + failures.map(function (day) { return day.date; }).join(', ') + '. Refresh to retry.'
        : (loading ? 'Loading available history…' : 'Showing available stored rounds for the selected date and the previous 7 days.');
      results.innerHTML = minutes.map(function (minute) {
        var current = days[0];
        var currentMarkup = current.loading ? '<p>Loading selected date…</p>'
          : current.error ? '<p class="cm-error">History could not be loaded.</p>'
            : summaryMarkup(matchingRounds(current.rounds, minute)) + rowsMarkup(matchingRounds(current.rounds, minute));
        var history = days.slice(1).map(function (day) {
          if (day.loading) return '<section class="cm-history-day"><h4>' + day.date + '</h4><p>Loading…</p></section>';
          if (day.error) return '<section class="cm-history-day"><h4>' + day.date + '</h4><p class="cm-error">History could not be loaded.</p></section>';
          var matches = matchingRounds(day.rounds, minute);
          return '<section class="cm-history-day"><h4>' + day.date + '</h4>' + summaryMarkup(matches) + rowsMarkup(matches) + '</section>';
        }).join('');
        return '<article class="cm-minute-result" data-minute="' + minute + '"><h3>Minute :' + minute + ' — ' + current.date + '</h3>'
          + currentMarkup + '<details' + (expandedMinutes.indexOf(minute) !== -1 ? ' open' : '') + '><summary>Previous 7 days</summary>' + history + '</details></article>';
      }).join('');
    }

    function load() {
      var date = dateInput.value;
      var today = options.today();
      dateInput.max = today;
      var parsed = new Date(date + 'T00:00:00Z');
      if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !isFinite(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== date || date > today) {
        requestId++;
        days = null;
        results.innerHTML = '';
        status.textContent = 'Choose a valid date up to today.';
        return;
      }
      var currentRequest = ++requestId;
      var now = Date.now();
      days = Array.from({ length: 8 }, function (_, index) {
        return { date: previousDate(date, index), loading: true };
      });
      render();
      days.forEach(function (entry, index) {
        var day = entry.date;
        var query = new URLSearchParams({ game: options.game, date: day });
        if (day === today) query.set('until', new Date(now).toISOString());
        return fetch(options.apiUrl + '?' + query.toString(), { cache: 'no-store' })
          .then(function (response) {
            if (!response.ok) throw new Error('HTTP ' + response.status);
            return response.json();
          }).then(function (payload) {
            if (!payload || !Array.isArray(payload.items)) throw new Error('Invalid history response');
            var rounds = payload.items.map(function (item, itemIndex) {
              var round = options.normalizeRound(item, itemIndex, day);
              if (round.instant === null || !/^\d{2}:\d{2}:\d{2}$/.test(round.timePK)) {
                throw new Error('Invalid round time at items[' + itemIndex + ']');
              }
              return round;
            }).filter(function (round) {
              return round.date === day && (day !== today || round.instant <= now);
            });
            return { date: day, rounds: rounds };
          }).catch(function (error) {
            console.error('Unable to load common minutes history for ' + day, error);
            return { date: day, error: true };
          }).then(function (loadedDay) {
            if (currentRequest !== requestId) return;
            days[index] = loadedDay;
            render();
          });
      });
    }

    function close() {
      if (panel.hidden) return;
      panel.hidden = true;
      roundsPanel.classList.remove('hidden');
      button.setAttribute('aria-expanded', 'false');
      button.classList.remove('is-action-active');
      requestId++;
    }

    button.addEventListener('click', function () {
      if (!panel.hidden) {
        close();
        return;
      }
      options.onOpen();
      roundsPanel.classList.add('hidden');
      panel.hidden = false;
      button.setAttribute('aria-expanded', 'true');
      button.classList.add('is-action-active');
      dateInput.max = options.today();
      if (!dateInput.value) dateInput.value = options.today();
      load();
      panel.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
    panel.querySelector('.cm-close').addEventListener('click', function () {
      close();
      button.focus();
    });
    panel.querySelector('.cm-refresh').addEventListener('click', load);
    dateInput.addEventListener('change', load);
    minuteInput.addEventListener('change', render);
    compareInputs.forEach(function (input) { input.addEventListener('change', render); });
    return { close: close };
  }

  return { init: init, previousDate: previousDate, matchingRounds: matchingRounds, summarize: summarize, color: color, formatTime: formatTime };
}));
