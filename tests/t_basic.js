(() => {
 var r = new KME.EquationRoot({fontSize: 32});
 var ev = k => ({key:k, shiftKey:false, ctrlKey:false});
 r.insertText('x');
 r.executeCommand('Super','Right'); r.insertText('2');
 r.handleKey(ev('ArrowRight'));
 r.insertText('+');
 r.executeCommand('Division','DivRegular'); r.insertText('a+b'); r.handleKey(ev('ArrowDown')); r.insertText('2c');
 r.handleKey(ev('ArrowRight'));
 r.insertText('=');
 r.executeCommand('SquareRoot'); r.insertText('y'); r.executeCommand('Sub','Right'); r.insertText('1');r.handleKey(ev('ArrowRight'));
 r.handleKey(ev('ArrowRight'));
 r.executeCommand('LeftRightBracket',['LeftRound','RightRound']);
 r.executeCommand('Division','DivRegular'); r.insertText('1'); r.handleKey(ev('ArrowDown')); r.insertText('n');
 r.handleKey(ev('ArrowRight')); r.handleKey(ev('ArrowRight'));
 r.executeCommand('SignComposite',['BottomAndTop','Sum']); r.insertText('k=1'); r.handleKey(ev('ArrowUp')); r.handleKey(ev('ArrowUp')); r.insertText('n');
 r.handleKey(ev('Tab')); r.insertText('k');
 r.handleKey(ev('Enter')); r.insertText('sin x');
 r.executeCommand('SignComposite',['SubAndSuper','Integral']); r.insertText('0'); r.handleKey(ev('ArrowUp')); r.insertText('1'); r.handleKey(ev('Tab')); r.insertText('f(x)dx');
 r.executeCommand('Matrix',[2,2]); r.insertText('a'); r.handleKey(ev('Tab')); r.insertText('b'); r.handleKey(ev('Tab')); r.insertText('c');r.handleKey(ev('Tab')); r.insertText('d');
 window._r = r;
 return {size: render(r), path: r.getCaretPath(), json: JSON.stringify(r.serialize()).length};
})()
