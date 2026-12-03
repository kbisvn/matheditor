(() => {
 var r = new KME.EquationRoot({fontSize: 32});
 var ev = (k,s) => ({key:k, shiftKey:!!s, ctrlKey:false});
 var log=[];
 r.insertText('ab');
 r.executeCommand('Division','DivRegular'); r.insertText('1'); r.handleKey(ev('ArrowDown')); r.insertText('2'); r.handleKey(ev('ArrowRight'));
 r.insertText('cd');
 log.push(JSON.stringify(r.getCaretPath()));
 // select from end back 4 positions (d,c, fraction, b)
 for (var i=0;i<4;i++) r.handleKey(ev('ArrowLeft', true));
 log.push('sel '+JSON.stringify(r.selectionRange() && [r.selectionRange().start, r.selectionRange().end]));
 var frag = r.copySelection(); log.push('frag rows '+frag.rows.length+' items '+frag.rows[0].length);
 r.handleKey(ev('Backspace'));
 log.push('after del texts '+r.container.rows[0].childEquations.map(c=>c.text||c.constructor.typeName).join('|'));
 r.pasteFragment(frag);
 log.push('after paste '+r.container.rows[0].childEquations.map(c=>c.text||c.constructor.typeName).join('|'));
 r.undo(); log.push('undo '+r.container.rows[0].childEquations.map(c=>c.text||c.constructor.typeName).join('|'));
 r.undo(); log.push('undo2 '+r.container.rows[0].childEquations.map(c=>c.text||c.constructor.typeName).join('|'));
 r.redo(); log.push('redo '+r.container.rows[0].childEquations.map(c=>c.text||c.constructor.typeName).join('|'));
 // wrap selection into sqrt
 r.selectAll(); r.executeCommand('SquareRoot');
 log.push('wrap '+r.container.rows[0].childEquations.map(c=>c.text||c.constructor.typeName).join('|'));
 // backspace twice deletes structure
 r.container.moveToEnd(); r.handleKey(ev('Backspace')); r.handleKey(ev('Backspace'));
 log.push('bs2 '+r.container.rows[0].childEquations.map(c=>c.text||c.constructor.typeName).join('|'));
 render(r);
 return log;
})()
