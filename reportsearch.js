/* CHAmp-Lite extra: Reports window + Report Search. NOT loaded at startup.
 * The Reports tile opens a small window with two choices: Ask Claude and Report Search.
 * Report Search: check the data you want (by category), pick filters and dates, run, get blue tables.
 * It only READS the saved lists. It never changes data. Vault and Register are not part of it. */
(function(){
  'use strict';
  if(Lite.reportSearch) return;
  var D = Lite.data, S = Lite.records.shared, esc = Lite.escapeHtml;
  var NEEDED = ['cows','calvings','breeding_records','treatments','weights','heat_log','general_notes','calf_treatments','calf_weights'];
  var BLUE = '#0274BA', LINE = '#2E88C4', INK = '#0C447C';

  // ---------- small helpers ----------
  function pad(n){ return n < 10 ? '0' + n : '' + n; }
  function isoOf(d){ return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function todayIso(){ return isoOf(new Date()); }
  function isoDaysAgo(n){ var d = new Date(); d.setDate(d.getDate() - n); return isoOf(d); }
  function stampDate(ts){ if(!ts) return ''; var d = new Date(ts); return isNaN(d) ? '' : isoOf(d); }
  function dShort(v){ return v ? S.fmtDateShort(String(v).slice(0, 10)) : ''; }
  function stamp(ts){
    if(!ts) return '';
    var d = new Date(ts); if(isNaN(d)) return '';
    return d.toLocaleDateString('en-US', { month: 'numeric', day: 'numeric', year: '2-digit' }) + ' ' + d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
  }
  function yn(v){ return v === true ? 'Yes' : (v && v !== false ? String(v) : ''); }
  function money(v){ return v == null || v === '' ? '' : '$' + v; }
  function txt(v){ return v == null ? '' : String(v); }
  function list(name){ return D[name] || []; }

  // ---------- what can be checked ----------
  // f(section, id, label, get) : get(record, cow, extra) gives the text shown in the table
  var FIELDS = [];
  function f(sec, id, label, get, always){ FIELDS.push({ sec: sec, id: id, label: label, get: get, always: !!always }); }
  f('cow', 'cow.number', 'Tag #', function(r){ return txt(r.number); }, true);
  f('cow', 'cow.lot', 'Location', function(r){ return txt(r.lot); });
  f('cow', 'cow.owner', 'Owner', function(r){ return txt(r.owner); });
  f('cow', 'cow.cow_group', 'Group', function(r){ return txt(r.cow_group); });
  f('cow', 'cow.status', 'Status', function(r){ return txt(r.status || 'Active'); });
  f('cow', 'cow.flag_note', 'Flag note', function(r){ return txt(r.flag_note); });
  f('cow', 'cow.herd_season', 'Herd season', function(r){ return txt(r.herd_season); });
  f('cow', 'cow.reg', 'Reg #', function(r){ return txt(r.reg_number); });
  f('cow', 'cow.added', 'Date added', function(r){ return dShort(r.added_at); });
  f('cow', 'cow.calved', 'Calved only', function(r){ return yn(r.calved); });
  f('cow', 'cow.calved_at', 'Calved marked date', function(r){ return stamp(r.calved_marked_at); });
  f('cow', 'cow.preg_bt', 'Preg BT only', function(r){ return yn(r.preg_bt); });
  f('cow', 'cow.tag_needed', 'Tag needed only', function(r){ return yn(r.tag_needed); });
  f('cow', 'cow.sell', 'Sell only', function(r){ return yn(r.sell); });
  f('cow', 'cow.in_heat', 'In heat only', function(r){ return yn(r.in_heat); });
  f('breeding', 'br.breed_date', 'Bred date', function(r){ return dShort(r.breed_date); });
  f('breeding', 'br.bred_to', 'Bred to', function(r){ return txt(r.bred_to || r.natural_sire); });
  f('breeding', 'br.method', 'Method', function(r){ return txt(r.pregnancy_method); });
  f('breeding', 'br.due', 'Due date', function(r){ return dShort(r.expected_due_date); });
  f('breeding', 'br.status', 'Preg status', function(r){ return txt(r.pregnancy_status); });
  f('breeding', 'br.open', 'Open date', function(r){ return dShort(r.open_date); });
  f('breeding', 'br.vet', 'Vet call date', function(r){ return dShort(r.vet_call_date); });
  f('breeding', 'br.natural', 'Natural sire', function(r){ return txt(r.natural_sire); });
  f('breeding', 'br.vetcalls', 'Vet calls', function(r){ return txt(r.vet_calls); });
  f('breeding', 'br.notes', 'Breeding notes', function(r){ return txt(r.notes); });
  f('calving', 'cv.date', 'Calving date', function(r){ return dShort(r.calving_date); });
  f('calving', 'cv.notes', 'Calving notes', function(r){ return txt(r.notes); });
  f('calving', 'cf.sex', 'Calf sex', function(r){ return txt(r.calf_sex); });
  f('calving', 'cf.bw', 'Birth weight', function(r){ return txt(r.birth_weight); });
  f('calving', 'cf.sire', 'Sire', function(r){ return txt(r.sire); });
  f('calving', 'cf.assist', 'Assisted birth', function(r){ return yn(r.birth_assist); });
  f('calving', 'cf.twin', 'Twin', function(r){ return yn(r.twin); });
  f('calving', 'cf.graft', 'Grafted', function(r){ return yn(r.grafted); });
  f('calving', 'cf.outcome', 'Outcome', function(r){ return txt(r.calf_outcome); });
  f('calving', 'cf.wdate', 'Weaning date', function(r){ return dShort(r.weaning_date); });
  f('calving', 'cf.wwt', 'Weaning weight', function(r){ return txt(r.weaning_weight); });
  f('calving', 'cf.sdate', 'Calf sold date', function(r){ return dShort(r.sold_date); });
  f('calving', 'cf.sto', 'Calf sold to', function(r){ return txt(r.sold_to); });
  f('calving', 'cf.sprice', 'Calf sold price', function(r){ return money(r.sold_price); });
  f('calving', 'cf.ddate', 'Died date', function(r){ return dShort(r.died_date); });
  f('calving', 'cf.dwhy', 'Died reason', function(r){ return txt(r.died_reason); });
  f('calving', 'cf.mother', 'Birth mother', function(r){ return txt(r.birth_mother); });
  f('calving', 'cf.newtag', 'Kept as tag #', function(r){ return txt(r.promoted_to_cow_number); });
  f('calving', 'cf.held', 'Held over only', function(r){ return yn(r.held_over); });
  f('calving', 'cf.tosell', 'Calf to sell only', function(r){ return yn(r.to_sell); });
  f('calving', 'cf.snotes', 'Calf sold notes', function(r){ return txt(r.sold_notes); });
  f('calf_treatments', 'ct.date', 'Calf treatment date', function(r){ return dShort(r.date); });
  f('calf_treatments', 'ct.med', 'Calf medicine', function(r){ return txt(r.medicine); });
  f('calf_treatments', 'ct.reason', 'Calf reason', function(r){ return txt(r.reason); });
  f('calf_treatments', 'ct.notes', 'Calf treatment notes', function(r){ return txt(r.notes); });
  f('calf_weights', 'cw.date', 'Calf weigh date', function(r){ return dShort(r.weigh_date); });
  f('calf_weights', 'cw.wt', 'Calf weight', function(r){ return txt(r.weight); });
  f('calf_weights', 'cw.notes', 'Calf weight notes', function(r){ return txt(r.notes); });
  f('treatments', 'tr.date', 'Date', function(r){ return dShort(r.date); });
  f('treatments', 'tr.med', 'Medicine', function(r){ return txt(r.medicine); });
  f('treatments', 'tr.reason', 'Reason', function(r){ return txt(r.reason); });
  f('treatments', 'tr.wd', 'Withdrawal days', function(r){ return txt(r.withdrawal_days); });
  f('treatments', 'tr.notes', 'Meds notes', function(r){ return txt(r.notes); });
  f('weights', 'wt.date', 'Weigh date', function(r){ return dShort(r.weigh_date); });
  f('weights', 'wt.wt', 'Weight', function(r){ return txt(r.weight); });
  f('weights', 'wt.notes', 'Weight notes', function(r){ return txt(r.notes); });
  f('heat', 'ht.at', 'Heat date and time', function(r){ return stamp(r.heated_at); });
  f('notes', 'nt.date', 'Note date', function(r){ return dShort(r.note_date); });
  f('notes', 'nt.note', 'General notes', function(r){ var d = dShort(r.note_date); return (d ? d + '  ' : '') + txt(r.note); });
  f('cow', 'sl.date', 'Sold date', function(r){ return dShort(r.sold_date); });
  f('cow', 'sl.to', 'Sold to', function(r){ return txt(r.sold_to); });
  f('cow', 'sl.price', 'Sold price', function(r){ return money(r.sold_price); });
  f('cow', 'sl.notes', 'Sold notes', function(r){ return txt(r.sold_notes); });

  // the columns on screen: [label, [field ids]]
  var CATS = [
    ['Cow', ['cow.number','cow.lot','cow.owner','cow.cow_group','cow.herd_season','cow.status','cow.flag_note','nt.note','cow.reg','cow.added','cow.calved','cow.calved_at','cow.preg_bt','cow.tag_needed','cow.sell','cow.in_heat','sl.date','sl.to','sl.price','sl.notes']],
    ['Breeding', ['br.breed_date','br.bred_to','br.method','br.due','br.status','br.open','br.vet','br.natural','br.vetcalls','br.notes','ht.at']],
    ['Calving', ['cv.date','cv.notes']],
    ['Calf', ['cf.sex','cf.bw','cf.sire','cf.assist','cf.twin','cf.graft','cf.outcome','cf.wdate','cf.wwt','ct.date','ct.med','ct.reason','ct.notes','cw.date','cw.wt','cw.notes','cf.sdate','cf.sto','cf.sprice','cf.snotes','cf.ddate','cf.dwhy','cf.mother','cf.newtag','cf.held','cf.tosell']],
    ['Meds', ['tr.date','tr.med','tr.reason','tr.wd','tr.notes']],
    ['Weights', ['wt.date','wt.wt','wt.notes']]
  ];
  var BYID = {}; FIELDS.forEach(function(x){ BYID[x.id] = x; });
  // kind 'pick' = a dropdown of choices appears when checked; 'yes' = checked means "only these"; 'flag' = only flagged cows
  function cfg(id, o){ var x = BYID[id]; for(var k in o) x[k] = o[k]; }
  [['cow.lot','All locations'],['cow.herd_season','All seasons'],['cow.owner','All owners'],['cow.cow_group','All groups'],['br.bred_to','All bulls'],['br.method','All methods'],['br.status','All'],
   ['cf.sex','All'],['cf.sire','All sires'],['cf.outcome','All outcomes'],['tr.med','All medicines'],['tr.reason','All reasons'],['ct.med','All medicines'],['ct.reason','All reasons'],['sl.to','All buyers']]
    .forEach(function(a){ cfg(a[0], { kind: 'pick', allText: a[1] }); });
  cfg('cow.status', { kind: 'status' });
  cfg('cow.flag_note', { kind: 'flag', label: 'Flagged cows only', head: 'Flag note' });
  cfg('cf.twin', { kind: 'yes', label: 'Twins only', head: 'Twin' });
  cfg('cf.graft', { kind: 'yes', label: 'Grafted only', head: 'Grafted' });
  cfg('cf.assist', { kind: 'yes', label: 'Assisted births only', head: 'Assisted birth' });
  [['cow.calved','Calved'],['cow.preg_bt','Preg BT'],['cow.tag_needed','Tag needed'],['cow.sell','Sell'],['cow.in_heat','In heat'],['cf.held','Held over'],['cf.tosell','Calf to sell']]
    .forEach(function(a){ cfg(a[0], { kind: 'yes', head: a[1] }); });
  function headOf(x){ return x.head || x.label; }
  function choicesFor(x){
    var rows = list(x.sec === 'cow' ? 'cows' : SECS[x.sec].table), seen = {}, out = [];
    rows.forEach(function(r){ var v = x.kind === 'status' ? txt(r.status || 'Active') : txt(x.get(r, r)).trim(); if(v && !seen[v]){ seen[v] = 1; out.push(v); } });
    if(x.kind === 'status') out = out.filter(function(v){ return v !== 'Active'; });
    return out.sort(function(a, b){ return a.localeCompare(b); });
  }

  // the lists a result can be built from, and the date each record is dated by
  var SECS = {
    breeding:        { table: 'breeding_records', title: 'Breeding',         date: function(r){ return r.breed_date || ''; } },
    calving:         { table: 'calvings', title: 'Calving and calves', date: function(r){ return r.calving_date || ''; } },
    treatments:      { table: 'treatments', title: 'Meds',           date: function(r){ return r.date || ''; } },
    weights:         { table: 'weights', title: 'Weights',          date: function(r){ return r.weigh_date || ''; } },
    heat:            { table: 'heat_log', title: 'Heat',             date: function(r){ return stampDate(r.heated_at); } },
    notes:           { table: 'general_notes', title: 'Notes',            date: function(r){ return r.note_date || ''; } },
    calf_treatments: { table: 'calf_treatments', title: 'Calf treatments',  date: function(r){ return r.date || ''; } },
    calf_weights:    { table: 'calf_weights', title: 'Calf weights',     date: function(r){ return r.weigh_date || ''; } }
  };
  var SEC_ORDER = ['breeding','calving','treatments','weights','heat','notes','calf_treatments','calf_weights'];
  // "Dates apply to" choices: which date a custom range is checked against
  var DATE_CHOICES = [
    ['', 'Each record’s own date', null, null],
    ['br.breed_date', 'Bred date', 'breeding', function(r){ return r.breed_date || ''; }],
    ['br.due', 'Due date', 'breeding', function(r){ return r.expected_due_date || ''; }],
    ['br.open', 'Open date', 'breeding', function(r){ return r.open_date || ''; }],
    ['cv.date', 'Calving date', 'calving', function(r){ return r.calving_date || ''; }],
    ['cf.wdate', 'Weaning date', 'calving', function(r){ return r.weaning_date || ''; }],
    ['tr.date', 'Meds date', 'treatments', function(r){ return r.date || ''; }],
    ['wt.date', 'Weigh date', 'weights', function(r){ return r.weigh_date || ''; }],
    ['ct.date', 'Calf treatment date', 'calf_treatments', function(r){ return r.date || ''; }],
    ['cw.date', 'Calf weigh date', 'calf_weights', function(r){ return r.weigh_date || ''; }]
  ];

  // ---------- what is remembered while the window is closed and reopened ----------
  var ST = fresh();
  function fresh(){
    var c = {}; c['cow.number'] = true;
    return { checked: c, order: [], hide: {}, sort: null, pick: {}, from: '', to: '', quick: 'all', dateField: '', ran: false, allBreed: false };
  }

  // ---------- build the result ----------
  function groupBy(rows, key){
    var m = {};
    rows.forEach(function(r){ var k = String(r[key]); (m[k] = m[k] || []).push(r); });
    return m;
  }
  function sortKey(v){
    v = txt(v).trim();
    var m = /^(\d{1,2})\/(\d{1,2})\/(\d{2,4})$/.exec(v);
    if(m){ var y = +m[3]; if(y < 100) y += 2000; return { n: y * 10000 + (+m[1]) * 100 + (+m[2]) }; }
    if(/^-?[\d.]+$/.test(v) && !isNaN(parseFloat(v))) return { n: parseFloat(v) };
    return { s: v };
  }
  function cmpCells(a, b){
    var ka = sortKey(a), kb = sortKey(b);
    if(ka.n !== undefined && kb.n !== undefined) return ka.n - kb.n;
    return txt(a).localeCompare(txt(b), undefined, { numeric: true, sensitivity: 'base' });
  }
  // sort the rows by the chosen column, then drop the columns whose dot is off
  function finishTable(t, ids){
    var si = ST.sort ? ids.indexOf(ST.sort.col) : -1;
    if(si >= 0){
      var dir = ST.sort.dir;
      t.rows.sort(function(a, b){
        var x = a.cells[si], y = b.cells[si];
        if(ids[si] === 'tag') return dir * Lite.cowNumCmp(a.tag, b.tag);
        var ex = txt(x) === '', ey = txt(y) === '';
        if(ex || ey) return ex === ey ? 0 : (ex ? 1 : -1);
        return dir * cmpCells(x, y);
      });
    }
    var keep = ids.map(function(id){ return !ST.hide[id]; });
    t.headers = t.headers.filter(function(h, i){ return keep[i]; });
    t.rows.forEach(function(r){ r.cells = r.cells.filter(function(c, i){ return keep[i]; }); });
    return t;
  }
  function buildResult(){
    var picked = FIELDS.filter(function(x){ return ST.checked[x.id]; });
    function ordAt(x){ var i = ST.order.indexOf(x.id); return i < 0 ? 999 : i; }
    picked = picked.map(function(x, i){ return { x: x, i: i }; }).sort(function(a, b){ return (ordAt(a.x) - ordAt(b.x)) || (a.i - b.i); }).map(function(o){ return o.x; });
    var cowCols = picked.filter(function(x){ return x.sec === 'cow' && !x.always; });
    var bySec = {};
    picked.forEach(function(x){ if(x.sec !== 'cow'){ (bySec[x.sec] = bySec[x.sec] || []).push(x); } });
    var secs = SEC_ORDER.filter(function(s){ return bySec[s]; });
    if(!cowCols.length && !secs.length) return { error: 'Check at least one item first.' };

    function on(id){ return !!ST.checked[id]; }
    var statusPick = on('cow.status') ? (ST.pick['cow.status'] || '__active__') : '__active__';
    var cowYes = FIELDS.filter(function(x){ return x.sec === 'cow' && x.kind === 'yes' && on(x.id); });
    var cowPicks = ['cow.lot','cow.owner','cow.cow_group','cow.herd_season','sl.to'].filter(function(id){ return on(id) && ST.pick[id]; });
    var cows = list('cows').filter(function(c){
      if(statusPick === '__active__'){ if(c.status && c.status !== 'Active') return false; }
      else if(statusPick !== '__all__' && txt(c.status || 'Active') !== statusPick) return false;
      if(on('cow.flag_note') && !c.needs_entry) return false;
      for(var y = 0; y < cowYes.length; y++){ if(cowYes[y].get(c) === '') return false; }
      for(var i = 0; i < cowPicks.length; i++){ if(BYID[cowPicks[i]].get(c) !== ST.pick[cowPicks[i]]) return false; }
      return true;
    }).sort(function(a, b){ return Lite.cowNumCmp(a.number, b.number); });

    var from = ST.from, to = ST.to, dateOn = !!(from || to);
    function inRange(iso){ return !!iso && (!from || iso >= from) && (!to || iso <= to); }
    var dc = null; DATE_CHOICES.forEach(function(d){ if(d[0] && d[0] === ST.dateField) dc = d; });

    // cow-level date filter (only when "Cow sold date" is the chosen date)
    var cowDateOn = dateOn && dc && dc[2] === 'cow';
    if(cowDateOn) cows = cows.filter(function(c){ return inRange(dc[3](c)); });

    var calvByCow = groupBy(list('calvings'), 'cow_number');
    var calvById = {}; list('calvings').forEach(function(c){ calvById[String(c.id)] = c; });
    var recs = {
      breeding: groupBy(list('breeding_records'), 'cow_number'),
      calving: calvByCow,
      treatments: groupBy(list('treatments'), 'cow_number'),
      weights: groupBy(list('weights'), 'cow_number'),
      heat: groupBy(list('heat_log'), 'cow_number'),
      notes: groupBy(list('general_notes'), 'cow_number')
    };
    var calfT = groupBy(list('calf_treatments'), 'calving_id'), calfW = groupBy(list('calf_weights'), 'calving_id');
    function recordsFor(sec, cow){
      var num = String(cow.number);
      if(sec === 'calf_treatments' || sec === 'calf_weights'){
        var src = sec === 'calf_treatments' ? calfT : calfW, out = [];
        (calvByCow[num] || []).forEach(function(cv){ (src[String(cv.id)] || []).forEach(function(r){ out.push({ rec: r, cv: cv }); }); });
        return out;
      }
      var mine = recs[sec][num] || [];
      if(sec === 'breeding' && !ST.allBreed && mine.length > 1){
        // newest breeding only (a redone ET replaces the earlier try)
        var best = mine[0];
        mine.forEach(function(r){ var a = r.breed_date || '', b = best.breed_date || ''; if(a > b || (a === b && (r.created_at || '') > (best.created_at || ''))) best = r; });
        mine = [best];
      }
      return mine.map(function(r){ return { rec: r }; });
    }
    function dateOf(sec, item){
      if(dc && dc[2] === sec) return dc[3](item.rec);
      return SECS[sec].date(item.rec);
    }
    function filtersThis(sec){ return dateOn && (!dc ? true : dc[2] === sec); }
    // choices made in this section (dropdowns and "only" checkboxes)
    function recFilters(sec){
      return (bySec[sec] || []).filter(function(x){ return (x.kind === 'pick' && ST.pick[x.id]) || x.kind === 'yes'; });
    }

    var tables = [];
    if(!secs.length){
      tables.push(finishTable({
        title: 'Cows',
        headers: ['Tag #'].concat(cowCols.map(headOf)),
        rows: cows.map(function(c){ return { tag: c.number, cells: [txt(c.number)].concat(cowCols.map(function(x){ return x.get(c); })) }; })
      }, ['tag'].concat(cowCols.map(function(x){ return x.id; }))));
    }else{
      // one table: one row per cow, every checked column side by side (in Column order)
      var allCols = picked.filter(function(x){ return !x.always; });
      var rfBy = {}; secs.forEach(function(sec){ rfBy[sec] = recFilters(sec); });
      var rows = [];
      cows.forEach(function(c){
        var items = {}, skip = false;
        secs.forEach(function(sec){
          var its = recordsFor(sec, c);
          if(filtersThis(sec)) its = its.filter(function(it){ return inRange(dateOf(sec, it)); });
          if(rfBy[sec].length) its = its.filter(function(it){ return rfBy[sec].every(function(x){ var v = x.get(it.rec, c); return x.kind === 'yes' ? v !== '' : v === ST.pick[x.id]; }); });
          its.sort(function(a, b){ return dateOf(sec, a) < dateOf(sec, b) ? -1 : dateOf(sec, a) > dateOf(sec, b) ? 1 : 0; });
          if(!its.length && (filtersThis(sec) || rfBy[sec].length)) skip = true;
          items[sec] = its;
        });
        if(skip) return;
        // newest record of each category; with "All breedings" a cow gets one row per breeding
        var lines = (ST.allBreed && items.breeding && items.breeding.length > 1) ? items.breeding : [null];
        lines.forEach(function(brItem){
          var cells = [txt(c.number)].concat(allCols.map(function(x){
            if(x.sec === 'cow') return x.get(c);
            var its = items[x.sec] || [], it = (x.sec === 'breeding' && brItem) ? brItem : its[its.length - 1];
            return it ? x.get(it.rec, c) : '';
          }));
          rows.push({ tag: c.number, cells: cells });
        });
      });
      tables.push(finishTable({ title: 'Cows', headers: ['Tag #'].concat(allCols.map(headOf)), rows: rows }, ['tag'].concat(allCols.map(function(x){ return x.id; }))));
    }
    return { tables: tables };
  }

  // ---------- show / print / text ----------
  var TD = 'padding:9px 8px;font-family:Arial,sans-serif;';
  function tableHtml(t, idx){
    if(!t.rows.length) return '<div style="font-family:Arial,sans-serif;font-size:14px;color:#0C447C;margin:4px 0 14px;">Nothing matched.</div>';
    var head = t.headers.map(function(h){ return '<th style="' + TD + 'text-align:left;font-size:12px;white-space:nowrap;">' + esc(h) + '</th>'; }).join('');
    var body = t.rows.map(function(r, i){
      return '<tr data-rs-tag="' + esc(r.tag) + '" style="background:' + (i % 2 === 0 ? '#fff' : '#E6F1FB') + ';cursor:pointer;">' + r.cells.map(function(c, j){
        return j === 0 ? '<td style="' + TD + 'font-size:16px;color:#0C447C;white-space:nowrap;"><b>#' + esc(c) + '</b></td>'
                       : '<td style="' + TD + 'font-size:14px;">' + esc(c) + '</td>';
      }).join('') + '</tr>';
    }).join('');
    return '<div style="overflow-x:auto;margin-bottom:14px;"><table style="width:100%;border-collapse:collapse;"><thead><tr style="background:' + BLUE + ';color:#fff;">' + head + '</tr></thead><tbody>' + body + '</tbody></table></div>';
  }
  function printResult(res, title){
    var out = document.getElementById('printListOutput');
    if(!out){ Lite.toast('Print is not available here'); return; }
    var html = res.tables.map(function(t){
      var th = t.headers.map(function(h){ return '<th style="text-align:left;padding:6px;border-bottom:2px solid #000;">' + esc(h) + '</th>'; }).join('');
      var tr = t.rows.map(function(r){ return '<tr>' + r.cells.map(function(c){ return '<td style="padding:6px;border-bottom:1px solid #ccc;">' + esc(c) + '</td>'; }).join('') + '</tr>'; }).join('');
      return '<h3 style="margin:16px 0 6px;">' + esc(t.title) + ' (' + t.rows.length + ')</h3><table style="width:100%;border-collapse:collapse;font-size:12px;"><thead><tr>' + th + '</tr></thead><tbody>' + tr + '</tbody></table>';
    }).join('');
    out.innerHTML = '<div style="padding:24px;font-family:Arial,sans-serif;color:#000;"><h2 style="margin:0 0 4px;">Farnan Cattle Co. — ' + esc(title) + '</h2><div style="font-size:13px;color:#555;margin-bottom:8px;">Printed ' + S.fmtDate(S.todayLocal()) + '</div>' + html + '</div>';
    document.body.classList.add('printing-list');
    requestAnimationFrame(function(){ requestAnimationFrame(function(){ window.print(); }); });
  }
  function textResult(res, title){
    var entries = [], n = 0;
    res.tables.forEach(function(t){
      t.rows.forEach(function(r){
        var parts = [];
        r.cells.forEach(function(c, j){ if(j === 0) parts.push('#' + c); else if(c) parts.push(t.headers[j] + ': ' + c); });
        entries.push({ id: n++, line: (res.tables.length > 1 ? t.title + ' — ' : '') + parts.join(', ') });
      });
    });
    if(!entries.length){ Lite.toast('Nothing in this report yet'); return; }
    if(!Lite.tools) Lite.toast('Opening Text…');
    Lite.loadExtra('tools').then(function(){ Lite.tools.sendText(title, entries); })
      .catch(function(){ Lite.toast('Text could not be loaded. Check your signal and try again.'); });
  }

  // ---------- the Report Search window ----------
  function distinct(rows, key){
    var seen = {}, out = [];
    rows.forEach(function(r){ var v = txt(r[key]).trim(); if(v && !seen[v]){ seen[v] = 1; out.push(v); } });
    return out.sort(function(a, b){ return a.localeCompare(b); });
  }
  var SEL_CSS = 'width:100%;box-sizing:border-box;background:#fff;border:2px solid ' + LINE + ';border-radius:10px;padding:10px 12px;font-family:Arial,sans-serif;font-size:16px;min-height:46px;color:#2B2620;';
  var LBL_CSS = 'font-family:Arial,sans-serif;font-size:12px;font-weight:700;color:' + INK + ';display:block;margin-bottom:3px;';
  var BTN_BLUE = 'background:' + BLUE + ';color:#fff;border-color:' + BLUE + ';';

  function options(values, current, first){
    var o = first.map(function(p){ return '<option value="' + esc(p[0]) + '"' + (p[0] === current ? ' selected' : '') + '>' + esc(p[1]) + '</option>'; });
    values.forEach(function(v){ o.push('<option value="' + esc(v) + '"' + (v === current ? ' selected' : '') + '>' + esc(v) + '</option>'); });
    return o.join('');
  }
  function applyQuick(q){
    if(q === 'today'){ ST.from = ST.to = todayIso(); }
    else if(q === '7'){ ST.from = isoDaysAgo(7); ST.to = todayIso(); }
    else if(q === '30'){ ST.from = isoDaysAgo(30); ST.to = todayIso(); }
    else if(q === 'year'){ ST.from = new Date().getFullYear() + '-01-01'; ST.to = todayIso(); }
    else if(q === 'all'){ ST.from = ''; ST.to = ''; }
  }
  function settingsNow(){
    var names = ST.order.map(function(id){ return headOf(BYID[id]); });
    return { checked: Object.keys(ST.checked).filter(function(k){ return ST.checked[k]; }), order: ST.order.slice(), pick: JSON.parse(JSON.stringify(ST.pick)),
      hide: JSON.parse(JSON.stringify(ST.hide)), sort: ST.sort ? { col: ST.sort.col, dir: ST.sort.dir } : null,
      quick: ST.quick, from: ST.from, to: ST.to, dateField: ST.dateField, allBreed: !!ST.allBreed, saved_on: Lite.records.shared.todayLocal(),
      summary: names.slice(0, 5).join(', ') + (names.length > 5 ? ' +' + (names.length - 5) + ' more' : '') };
  }
  function openSaved(row){
    var st = row.settings || {}; ST = fresh();
    (st.checked || []).forEach(function(id){ if(BYID[id]) ST.checked[id] = true; });
    ST.order = (st.order || []).filter(function(id){ return BYID[id] && ST.checked[id]; });
    Object.keys(ST.checked).forEach(function(id){ if(!BYID[id].always && ST.order.indexOf(id) < 0) ST.order.push(id); });
    ST.pick = st.pick || {}; ST.dateField = st.dateField || ''; ST.allBreed = st.allBreed === true;
    Object.keys(st.hide || {}).forEach(function(id){ if(ST.checked[id]) ST.hide[id] = true; });
    if(st.sort && (st.sort.col === 'tag' || ST.checked[st.sort.col])) ST.sort = { col: st.sort.col, dir: st.sort.dir === -1 ? -1 : 1 };
    ST.quick = st.quick || 'all'; ST.from = st.from || ''; ST.to = st.to || '';
    if(['today','7','30','year','all'].indexOf(ST.quick) >= 0) applyQuick(ST.quick);
    ST.ran = true;
    openSearch(isWide() ? null : { phone: true, title: row.name });
  }
  function isWide(){ return document.body.classList.contains('lite-wide'); }
  function openSearch(opts){
    var phone = !!(opts && opts.phone);
    function reopen(){ openSearch(opts); }
    Lite.addStyles && Lite.addStyles();
    Lite.useSaved(NEEDED.filter(function(n){ return !Lite.liveAt[n]; }));
    Lite.need(NEEDED);
    var modal = Lite.openModal('<div id="rsRoot"></div>');
    modal.style.color = '#2B2620';
    var root = modal.querySelector('#rsRoot');
    var result = null;
    var openCat = 'Cow';

    function counts(){
      var n = 0, cats = 0;
      CATS.forEach(function(c){ var k = c[1].filter(function(id){ return ST.checked[id] && !BYID[id].always; }).length; if(k){ n += k; cats++; } });
      return n ? n + ' item' + (n !== 1 ? 's' : '') + ' checked from ' + cats + ' categor' + (cats !== 1 ? 'ies' : 'y') + '.' : 'Nothing checked yet. Tag # is always included.';
    }
    function draw(){
      if(phone){
        root.innerHTML = '<div class="modal-title" style="display:flex;justify-content:space-between;align-items:center;"><span>' + esc(opts.title || 'Report') + '</span><button class="modal-top-close-btn" style="background:none;border:none;font-size:26px;color:#a08f6b;cursor:pointer;line-height:1;padding:0 2px;">&times;</button></div>' +
          '<div id="rsResults"></div><div class="modal-actions"><button class="btn btn-full" id="rsClose" style="' + BTN_BLUE + '">Close</button></div>';
        root.querySelectorAll('.modal-top-close-btn, #rsClose').forEach(function(b){ b.addEventListener('click', Lite.closeModal); });
        showResult(false);
        return;
      }
      var SMALL = 'width:100%;box-sizing:border-box;background:#fff;border:2px solid ' + LINE + ';border-radius:8px;padding:4px 8px;font-family:Arial,sans-serif;font-size:13px;min-height:30px;color:#2B2620;';
      var SMLBL = 'font-family:Arial,sans-serif;font-size:10px;color:#6b6350;display:block;margin:0 0 1px;';
      var SBTN = 'border-radius:8px;font-family:Arial,sans-serif;font-weight:700;font-size:12px;cursor:pointer;padding:0 14px;height:32px;border:2px solid ' + BLUE + ';';
      var CATCOLS = { Cow: 2, Breeding: 2, Calving: 2, Calf: 2, Meds: 2, Weights: 2 };
      var catBox = {};
      CATS.forEach(function(c){
        var cols = CATCOLS[c[0]] || 1, isOpen = openCat === c[0];
        var tot = c[1].filter(function(id){ return !BYID[id].always; }).length;
        var on = c[1].filter(function(id){ return ST.checked[id] && !BYID[id].always; }).length;
        var cells = c[1].map(function(id, n){
          var x = BYID[id], isOn = ST.checked[id] || x.always, dd = '', r = Math.floor(n / cols);
          if(isOn && (x.kind === 'pick' || x.kind === 'status')){
            var first = x.kind === 'status' ? [['__active__', 'Active cows'], ['__all__', 'All cows']] : [['', x.allText]];
            var cur = ST.pick[id] || (x.kind === 'status' ? '__active__' : '');
            dd = '<select data-rs-pick="' + id + '" style="' + SMALL + 'font-size:12px;margin:0 0 5px;">' + options(choicesFor(x), cur, first) + '</select>';
          }
          return '<div style="border-top:1px solid #cfe0ee;padding:0 6px;' + (r % 2 ? 'background:#E6F1FB;' : '') + '"><label style="display:flex;align-items:center;gap:6px;font-family:Arial,sans-serif;font-size:11px;line-height:1.2;color:#2B2620;min-height:28px;padding:3px 0;cursor:pointer;">' +
            '<input type="checkbox" data-rs-id="' + id + '"' + (isOn ? ' checked' : '') + (x.always ? ' disabled' : '') + ' style="width:14px;height:14px;flex:0 0 14px;accent-color:' + BLUE + ';"/>' + '<span>' + esc(x.label) + '</span>' + ((x.kind === 'pick' || x.kind === 'status') ? '<svg width="14" height="14" viewBox="0 0 22 22" aria-hidden="true" style="flex:0 0 14px;margin-left:auto;"><path d="M4 7L11 15L18 7Z" fill="#2E8B3D"/></svg>' : '') + '</label>' + dd + '</div>';
        });
        var rows = Math.ceil(cells.length / cols);
        for(var k = cells.length; k < rows * cols; k++) cells.push('<div style="border-top:1px solid #cfe0ee;' + (Math.floor(k / cols) % 2 ? 'background:#E6F1FB;' : '') + '"></div>');
        var chev = '<svg width="14" height="14" viewBox="0 0 22 22" aria-hidden="true" style="flex:0 0 14px;"><path d="' + (isOpen ? 'M4 15L11 7L18 15Z' : 'M4 7L11 15L18 7Z') + '" fill="#fff"/></svg>';
        catBox[c[0]] = '<div style="background:#fff;border:2px solid ' + LINE + ';border-radius:8px;overflow:hidden;">' +
          '<div data-rs-fold="' + esc(c[0]) + '" style="background:' + BLUE + ';color:#fff;font-family:Arial,sans-serif;font-weight:700;font-size:12px;padding:8px;display:flex;justify-content:space-between;align-items:center;gap:8px;cursor:pointer;"><span style="flex:1;">' + esc(c[0]) + '</span><span style="font-weight:400;font-size:11px;">' + on + ' of ' + tot + '</span>' + (isOpen ? '<span data-rs-all="' + esc(c[0]) + '" style="font-weight:400;font-size:11px;text-decoration:underline;">all</span>' : '') + chev + '</div>' +
          (isOpen && c[0] === 'Breeding' ? '<div style="display:flex;gap:6px;padding:8px;border-bottom:1px solid #cfe0ee;">' + [[0, 'Latest only'], [1, 'All breedings']].map(function(o){ var on2 = (!!ST.allBreed) === !!o[0]; return '<div data-rs-allbreed="' + o[0] + '" style="flex:1;text-align:center;padding:7px 4px;border-radius:8px;font-family:Arial,sans-serif;font-weight:700;font-size:12px;cursor:pointer;border:2px solid ' + (on2 ? '#2E8B3D' : BLUE) + ';background:' + (on2 ? '#2E8B3D' : '#fff') + ';color:' + (on2 ? '#fff' : INK) + ';">' + o[1] + '</div>'; }).join('') + '</div>' +
            '<div style="font-family:Arial,sans-serif;font-size:10px;color:#6b6350;padding:5px 8px;border-bottom:1px solid #cfe0ee;">' + (ST.allBreed ? 'Every breeding record shows, so a cow can have more than one row.' : 'One row per cow: her newest breeding only.') + '</div>' : '') +
          (isOpen ? '<div style="display:grid;grid-template-columns:repeat(' + cols + ',1fr);grid-auto-rows:auto;">' + cells.join('') + '</div>' : '') + '</div>';
      });
      function sortBtn(col){
        var cur = ST.sort && ST.sort.col === col ? ST.sort.dir : 0;
        return '<span data-rs-sort="' + col + '" style="cursor:pointer;border:2px solid ' + BLUE + ';border-radius:6px;padding:2px 6px;font-weight:700;font-size:10px;white-space:nowrap;' + (cur ? 'background:' + BLUE + ';color:#fff;' : 'color:' + INK + ';') + '">' + (cur === 1 ? 'A→Z' : cur === -1 ? 'Z→A' : 'Sort') + '</span>';
      }
      var ROWCSS = 'display:flex;align-items:center;gap:4px;font-family:Arial,sans-serif;font-size:11px;color:#2B2620;padding:3px 5px;min-height:28px;border-top:1px solid #cfe0ee;';
      function numDot(n){ return '<span style="width:16px;height:16px;flex:0 0 16px;border-radius:50%;background:#0C447C;color:#fff;font-size:10px;font-weight:700;display:inline-flex;align-items:center;justify-content:center;">' + n + '</span>'; }
      var orderHtml = '<div style="background:#fff;border:2px solid ' + LINE + ';border-radius:8px;overflow:hidden;display:flex;flex-direction:column;">' +
        '<div style="background:' + BLUE + ';color:#fff;font-family:Arial,sans-serif;font-weight:700;font-size:12px;padding:8px;display:flex;justify-content:space-between;"><span>Column order</span><span style="font-weight:400;font-size:11px;">' + (ST.order.length + 1) + ' column' + (ST.order.length ? 's' : '') + '</span></div>' +
        '<div style="' + ROWCSS + '">' + numDot(1) + '<span style="width:14px;flex:0 0 14px;"></span><span style="flex:1;">Tag #</span>' + sortBtn('tag') + '<span style="width:34px;flex:0 0 34px;"></span></div>' +
        ST.order.map(function(id, i){
          var arrow = function(d, path){ return '<span data-rs-move="' + d + '" data-rs-mid="' + id + '" style="cursor:pointer;display:inline-flex;"><svg width="17" height="17" viewBox="0 0 22 22"><path d="' + path + '" fill="#2E8B3D"/></svg></span>'; };
          var shown = !ST.hide[id];
          var dot = '<span data-rs-dot="' + id + '" title="' + (shown ? 'Showing' : 'Hidden') + '" style="cursor:pointer;width:14px;height:14px;flex:0 0 14px;box-sizing:border-box;border:2px solid ' + BLUE + ';border-radius:50%;display:inline-flex;align-items:center;justify-content:center;background:#fff;">' + (shown ? '<span style="width:6px;height:6px;border-radius:50%;background:' + BLUE + ';"></span>' : '') + '</span>';
          return '<div style="' + ROWCSS + (i % 2 === 0 ? 'background:#E6F1FB;' : '') + '">' + numDot(i + 2) + dot + '<span style="flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;' + (shown ? '' : 'color:#8a8163;text-decoration:line-through;') + '">' + esc(headOf(BYID[id])) + '</span>' + sortBtn(id) +
            '<span style="display:inline-flex;width:34px;flex:0 0 34px;justify-content:flex-end;">' + (i > 0 ? arrow('up', 'M4 15L11 7L18 15Z') : '') + (i < ST.order.length - 1 ? arrow('down', 'M4 7L11 15L18 7Z') : '') + '</span></div>';
        }).join('') +
        '<div style="font-family:Arial,sans-serif;font-size:10px;color:#8a8163;padding:5px 8px;border-top:1px solid #cfe0ee;">The dot shows or hides a column (hidden still filters). Arrows move it.</div></div>';
      var quick = [['today', 'Today'], ['7', 'Last 7 days'], ['30', 'Last 30 days'], ['year', 'This year'], ['all', 'All dates'], ['custom', 'Custom']];
      var SLBL = 'font-family:Arial,sans-serif;font-size:10px;color:#6b6350;display:block;margin:0 0 1px;';
      var SLBL = 'font-family:Arial,sans-serif;font-size:10px;color:#6b6350;display:block;margin:0 0 1px;';
      var datesBox = '<div style="background:#fff;border:2px solid ' + LINE + ';border-radius:8px;overflow:hidden;">' +
        '<div style="background:' + BLUE + ';color:#fff;font-family:Arial,sans-serif;font-weight:700;font-size:12px;padding:6px 8px;">Dates</div>' +
        '<div style="padding:6px;display:flex;flex-direction:column;gap:5px;">' +
        '<div><label style="' + SLBL + '">Range</label><select id="rsQuick" style="' + SMALL + 'font-size:12px;">' + quick.map(function(q){ return '<option value="' + q[0] + '"' + (q[0] === ST.quick ? ' selected' : '') + '>' + q[1] + '</option>'; }).join('') + '</select></div>' +
        '<div><label style="' + SLBL + '">Dates apply to</label><select id="rsDateField" style="' + SMALL + 'font-size:12px;">' + DATE_CHOICES.map(function(d){ return '<option value="' + esc(d[0]) + '"' + (d[0] === ST.dateField ? ' selected' : '') + '>' + esc(d[1]) + '</option>'; }).join('') + '</select></div>' +
        '<div><label style="' + SLBL + '">From</label><input type="date" id="rsFrom" value="' + esc(ST.from) + '" style="' + SMALL + 'font-size:12px;padding:4px 4px;"/></div>' +
        '<div><label style="' + SLBL + '">To</label><input type="date" id="rsTo" value="' + esc(ST.to) + '" style="' + SMALL + 'font-size:12px;padding:4px 4px;"/></div></div></div>';
      root.innerHTML =
        '<div class="modal-title" style="display:flex;justify-content:space-between;align-items:center;"><span>Report Search</span>' +
          '<button class="modal-top-close-btn" style="background:none;border:none;font-size:26px;color:#a08f6b;cursor:pointer;line-height:1;padding:0 2px;">&times;</button></div>' +
        '<div style="font-family:Arial,sans-serif;font-size:12px;color:#8a8163;margin-bottom:10px;">Check the data you want, pick your filters and dates, then run. It only reads your records.</div>' +
        '<div style="display:grid;grid-template-columns:minmax(0,1fr) minmax(0,2.6fr) minmax(0,1.5fr);gap:6px;align-items:start;">' +
          datesBox + '<div style="display:flex;flex-direction:column;gap:6px;">' + catBox.Cow + catBox.Breeding + catBox.Calving + catBox.Calf + catBox.Meds + catBox.Weights + '</div>' + orderHtml + '</div>' +
        '<div style="display:flex;align-items:center;gap:6px;margin-top:10px;">' +
          '<div id="rsSummary" style="flex:1;font-family:Arial,sans-serif;font-size:12px;color:' + INK + ';">' + esc(counts()) + '</div>' +
          '<button type="button" id="rsRun" style="' + SBTN + 'background:' + BLUE + ';color:#fff;">Run Report</button>' +
          '<button type="button" id="rsClear" style="' + SBTN + 'background:#fff;color:' + INK + ';">Clear</button>' +
          '<button type="button" id="rsClose" style="' + SBTN + 'background:#fff;color:' + INK + ';">Close</button></div>' +
        '<div id="rsResults" style="margin-top:12px;"></div>';
      wire();
      if(ST.ran) showResult(false);
    }
    function showResult(scroll){
      var box = root.querySelector('#rsResults');
      result = buildResult();
      if(result.error){ box.innerHTML = '<div style="font-family:Arial,sans-serif;font-size:14px;color:#8B2E2E;">' + esc(result.error) + '</div>'; return; }
      var total = 0;
      var html = '<div style="font-family:Arial,sans-serif;font-size:13px;color:' + INK + ';margin-bottom:8px;">Tap a cow to open her card.</div>';
      result.tables.forEach(function(t, i){
        total += t.rows.length;
        html += (result.tables.length > 1 || t.title !== 'Cows' ? '<div style="font-family:Arial,sans-serif;font-weight:700;font-size:15px;color:' + INK + ';margin:6px 0 4px;">' + esc(t.title) + ' (' + t.rows.length + ')</div>' : '<div style="font-family:Arial,sans-serif;font-weight:700;font-size:15px;color:' + INK + ';margin:6px 0 4px;">' + t.rows.length + ' cow' + (t.rows.length !== 1 ? 's' : '') + '</div>') + tableHtml(t, i);
      });
      var RB = 'border-radius:8px;font-family:Arial,sans-serif;font-weight:700;font-size:12px;cursor:pointer;padding:0 14px;height:32px;border:2px solid ' + BLUE + ';background:#fff;color:' + INK + ';';
      html += '<div style="display:flex;gap:6px;margin:8px 0 6px;"><button type="button" id="rsPrint" style="' + RB + '">🖨️ Print</button><button type="button" id="rsText" style="' + RB + '">✉️ Text</button><button type="button" id="rsXls" style="' + RB + '">📊 Export to Excel</button>' +
        (phone ? '' : '<button type="button" id="rsSave" style="' + RB + 'background:#2E8B3D;color:#fff;border-color:#2E8B3D;">⭐ Save this report</button>') + '</div>';
      box.innerHTML = html;
      box.querySelectorAll('[data-rs-tag]').forEach(function(tr){
        tr.addEventListener('click', function(){ Lite.openCardPopup(tr.getAttribute('data-rs-tag'), reopen, phone ? '← Back to the report' : '← Back to Report Search'); });
      });
      box.querySelector('#rsPrint').addEventListener('click', function(){ if(!total){ Lite.toast('Nothing in this report yet'); return; } printResult(result, 'Report Search'); });
      box.querySelector('#rsText').addEventListener('click', function(){ textResult(result, 'Report Search'); });
      box.querySelector('#rsXls').addEventListener('click', function(){
        var t = result.tables[0];
        if(!t || !t.rows.length){ Lite.toast('Nothing in this report yet'); return; }
        Lite.loadExtra('tools').then(function(){
          Lite.tools.exportTable('Report Search', t.headers, t.rows.map(function(r){ return r.cells; }));
        }).catch(function(){ Lite.toast('Export could not be loaded. Check your signal and try again.'); });
      });
      if(box.querySelector('#rsSave')) box.querySelector('#rsSave').addEventListener('click', function(){
        Lite.loadExtra('askclaude').then(function(){
          Lite.savedReports.saveModal({ name: '', type: 'report_search', settings: settingsNow() });
        }).catch(function(){ Lite.toast('Could not open saving. Check your signal and try again.'); });
      });
      if(scroll) box.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
    function wire(){
      root.querySelectorAll('.modal-top-close-btn, #rsClose').forEach(function(b){ b.addEventListener('click', Lite.closeModal); });
      function updSummary(){ var s = root.querySelector('#rsSummary'); if(s) s.textContent = counts(); }
      root.querySelectorAll('[data-rs-id]').forEach(function(cb){
        cb.addEventListener('change', function(){
          var id = cb.getAttribute('data-rs-id'); ST.checked[id] = cb.checked; updSummary();
          var oi = ST.order.indexOf(id); if(cb.checked && oi < 0) ST.order.push(id); if(!cb.checked && oi >= 0) ST.order.splice(oi, 1);
          if(!cb.checked){ delete ST.hide[id]; if(ST.sort && ST.sort.col === id) ST.sort = null; }
          draw(); return;
          if(BYID[id].kind === 'pick' || BYID[id].kind === 'status'){ if(!cb.checked) delete ST.pick[id]; draw(); }
        });
      });
      root.querySelectorAll('[data-rs-dot]').forEach(function(d){
        d.addEventListener('click', function(){ var id = d.getAttribute('data-rs-dot'); if(ST.hide[id]) delete ST.hide[id]; else ST.hide[id] = true; draw(); });
      });
      root.querySelectorAll('[data-rs-sort]').forEach(function(d){
        d.addEventListener('click', function(){
          var id = d.getAttribute('data-rs-sort');
          if(!ST.sort || ST.sort.col !== id) ST.sort = { col: id, dir: 1 };
          else if(ST.sort.dir === 1) ST.sort.dir = -1;
          else ST.sort = null;
          draw();
        });
      });
      root.querySelectorAll('[data-rs-move]').forEach(function(a){
        a.addEventListener('click', function(){
          var id = a.getAttribute('data-rs-mid'), i = ST.order.indexOf(id), j = a.getAttribute('data-rs-move') === 'up' ? i - 1 : i + 1;
          if(i < 0 || j < 0 || j >= ST.order.length) return;
          var t = ST.order[i]; ST.order[i] = ST.order[j]; ST.order[j] = t; draw();
        });
      });
      root.querySelectorAll('[data-rs-pick]').forEach(function(sel){
        sel.addEventListener('change', function(){ ST.pick[sel.getAttribute('data-rs-pick')] = sel.value; });
      });
      root.querySelectorAll('[data-rs-allbreed]').forEach(function(b){
        b.addEventListener('click', function(){ ST.allBreed = b.getAttribute('data-rs-allbreed') === '1'; draw(); });
      });
      root.querySelectorAll('[data-rs-fold]').forEach(function(h){
        h.addEventListener('click', function(){ var n = h.getAttribute('data-rs-fold'); openCat = openCat === n ? '' : n; draw(); });
      });
      root.querySelectorAll('[data-rs-all]').forEach(function(a){
        a.addEventListener('click', function(ev){ ev.stopPropagation();
          var cat = CATS.filter(function(c){ return c[0] === a.getAttribute('data-rs-all'); })[0];
          var ids = cat[1].filter(function(id){ return !BYID[id].always && BYID[id].kind !== 'yes' && BYID[id].kind !== 'flag'; });
          var on = !ids.every(function(id){ return ST.checked[id]; });
          ids.forEach(function(id){ ST.checked[id] = on; if(!on) delete ST.pick[id]; var oi = ST.order.indexOf(id); if(on && oi < 0) ST.order.push(id); if(!on && oi >= 0) ST.order.splice(oi, 1); if(!on){ delete ST.hide[id]; if(ST.sort && ST.sort.col === id) ST.sort = null; } });
          draw();
        });
      });
      root.querySelector('#rsDateField').addEventListener('change', function(e){ ST.dateField = e.target.value; });
      root.querySelector('#rsQuick').addEventListener('change', function(e){
        var q = e.target.value; ST.quick = q;
        if(q !== 'custom') applyQuick(q);
        draw();
      });
      function custom(){ ST.from = root.querySelector('#rsFrom').value; ST.to = root.querySelector('#rsTo').value; ST.quick = (ST.from || ST.to) ? 'custom' : 'all'; root.querySelector('#rsQuick').value = ST.quick; }
      root.querySelector('#rsFrom').addEventListener('change', custom);
      root.querySelector('#rsTo').addEventListener('change', custom);
      root.querySelector('#rsRun').addEventListener('click', function(){ ST.ran = true; showResult(true); });
      root.querySelector('#rsClear').addEventListener('click', function(){ ST = fresh(); draw(); });
    }
    draw();
    // refresh the lists from the database behind the window; redraw (checks and filters are kept)
    var stale = NEEDED.filter(function(n){ return !Lite.liveAt[n] || Date.now() - Lite.liveAt[n] > 60000; });
    if(stale.length) Lite.load(stale).then(function(){
      if(document.body.contains(root) && !(document.activeElement && /INPUT|SELECT/.test(document.activeElement.tagName))) draw();
    });
  }

  // ---------- the Reports window (opened by the Reports tile) ----------
  function openMenu(){
    if(Lite.addStyles) Lite.addStyles();
    var modal = Lite.openModal(
      '<div class="modal-title" style="display:flex;justify-content:space-between;align-items:center;"><span>Reports</span>' +
        '<button class="modal-top-close-btn" style="background:none;border:none;font-size:26px;color:#a08f6b;cursor:pointer;line-height:1;padding:0 2px;">&times;</button></div>' +
      '<button type="button" id="rpAsk" style="display:block;width:100%;text-align:left;background:' + LINE + ';color:#fff;border:none;border-radius:10px;padding:14px;margin-bottom:8px;cursor:pointer;font-family:Arial,sans-serif;"><div style="font-weight:700;font-size:15px;">💬 Ask Claude</div><div style="font-size:12px;margin-top:2px;">Ask a question in plain words. Saved Reports are here.</div></button>' +
      (isWide() ? '<button type="button" id="rpSearch" style="display:block;width:100%;text-align:left;background:' + LINE + ';color:#fff;border:none;border-radius:10px;padding:14px;margin-bottom:8px;cursor:pointer;font-family:Arial,sans-serif;"><div style="font-weight:700;font-size:15px;">🔍 Report Search</div><div style="font-size:12px;margin-top:2px;">Check the data you want and get a table.</div></button>' : '') +
      '<button type="button" id="rpSaved" style="display:block;width:100%;text-align:left;background:' + LINE + ';color:#fff;border:none;border-radius:10px;padding:14px;margin-bottom:14px;cursor:pointer;font-family:Arial,sans-serif;"><div style="font-weight:700;font-size:15px;">⭐ Saved Reports</div><div style="font-size:12px;margin-top:2px;">Open, star, rename, move or delete your saved reports.</div></button>' +
      '<div id="rpStarred"></div>' +
      '<div class="modal-actions"><button class="btn btn-full" id="rpClose" style="' + BTN_BLUE + '">Close</button></div>');
    try{ var rpBox = modal.classList && modal.classList.contains('modal') ? modal : modal.querySelector('.modal'); if(rpBox){ rpBox.classList.add('rp-menu'); rpBox.parentNode.classList.add('lite-left'); } }catch(e){}
    modal.querySelector('.modal-top-close-btn').addEventListener('click', Lite.closeModal);
    modal.querySelector('#rpClose').addEventListener('click', Lite.closeModal);
    if(modal.querySelector('#rpSearch')) modal.querySelector('#rpSearch').addEventListener('click', function(){ Lite.closeModal(); openSearch(); });
    modal.querySelector('#rpSaved').addEventListener('click', function(){
      Lite.closeModal();
      Lite.loadExtra('askclaude').then(function(){ Lite.savedReports.listModal(); })
        .catch(function(){ Lite.toast('Saved Reports could not be loaded. Check your signal and try again.'); });
    });
    var starBox = modal.querySelector('#rpStarred');
    function drawStarred(){
      var list = Lite.savedReports ? Lite.savedReports.starred() : [];
      if(!list.length){ starBox.innerHTML = ''; return; }
      starBox.innerHTML = '<div style="font-family:Arial,sans-serif;font-size:12px;font-weight:700;color:' + INK + ';margin:0 0 6px;">★ Starred</div>' +
        '<div style="background:#fff;border:2px solid ' + LINE + ';border-radius:8px;margin-bottom:14px;overflow:hidden;">' + list.map(function(r, i){
          var st = r.settings || {};
          return '<div data-rp-star="' + esc(r.id) + '" style="cursor:pointer;padding:10px 12px;font-family:Arial,sans-serif;' + (i ? 'border-top:1px solid #cfe0ee;' : '') + '"><div style="font-weight:700;font-size:15px;color:' + INK + ';">' + esc(r.name) + '</div><div style="font-size:12px;color:#6b6350;">' + (r.report_type === 'pdf' ? '📄 PDF' + (st.summary ? ' — ' + esc(st.summary) : '') : r.report_type === 'report_search' ? '🔍 Report Search' + (st.summary ? ' — ' + esc(st.summary) : '') : '💬 Ask Claude' + (st.question ? ' — ' + esc(st.question) : '')) + '</div></div>';
        }).join('') + '</div>';
    }
    starBox.addEventListener('click', function(e){
      var d = e.target.closest('[data-rp-star]'); if(!d) return;
      var r = Lite.savedReports.find(d.getAttribute('data-rp-star')); if(!r) return;
      Lite.closeModal();
      if(r.report_type === 'report_search') openSaved(r);
      else Lite.loadExtra('askclaude').then(function(){ Lite.askClaude.open(r); }).catch(function(){ Lite.toast('Could not open it. Check your signal and try again.'); });
    });
    Lite.loadExtra('askclaude').then(function(){ return Lite.savedReports.load(); }).then(function(ok){ if(ok && document.body.contains(starBox)) drawStarred(); }).catch(function(){});
    modal.querySelector('#rpAsk').addEventListener('click', function(){
      Lite.closeModal();
      if(!Lite.askClaude) Lite.toast('Opening Ask Claude…');
      Lite.loadExtra('askclaude').then(function(){ if(!document.querySelector('.modal-backdrop')) Lite.askClaude.open(); })
        .catch(function(){ Lite.toast('Ask Claude could not be loaded. Check your signal and try again.'); });
    });
  }

  Lite.reportSearch = { open: function(){ openSearch(); }, openSaved: openSaved };
  Lite.reportsMenu = { open: openMenu };
})();
