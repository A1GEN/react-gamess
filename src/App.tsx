import React, { useState, useCallback, useMemo } from 'react';
import { Button, Card, Row, Col, Typography, InputNumber, Space, Switch, Segmented, Progress, Tag } from 'antd';
import { Gem, Bomb, Target, Bot, Trophy, History } from 'lucide-react';

const { Text } = Typography;

const audio = {
  play: (f: number, type: OscillatorType = 'sine', d = 0.1) => {
    try {
      const c = new (window.AudioContext || (window as any).webkitAudioContext)();
      const o = c.createOscillator();
      const g = c.createGain();
      o.type = type; o.frequency.value = f;
      g.gain.exponentialRampToValueAtTime(0.01, c.currentTime + d);
      o.connect(g); g.connect(c.destination);
      o.start(); o.stop(c.currentTime + d);
    } catch (e) {}
  },
  playWin: () => [523, 659, 783, 1046].forEach((f, i) => setTimeout(() => audio.play(f, 'square', 0.2), i * 100))
};

export default function App() {
  const [balance, setBalance] = useState(10000);
  const [bet, setBet] = useState(100);
  const [minesCount, setMinesCount] = useState(3);
  const [grid, setGrid] = useState(Array(25).fill(null).map((_, i) => ({ id: i, isMine: false, isOpened: false })));
  const [status, setStatus] = useState<'idle' | 'playing' | 'ended'>('idle');
  const [gemsFound, setGemsFound] = useState(0);
  const [history, setHistory] = useState<any[]>([]);
  const [shake, setShake] = useState(false);

  const [autoMode, setAutoMode] = useState(false);
  const [selectedCells, setSelectedCells] = useState<number[]>([]);
  const [autoRounds, setAutoRounds] = useState(5);
  const [isBotRunning, setIsBotRunning] = useState(false);

  const getMult = (found: number) => {
    let res = 1;
    for (let i = 0; i < found; i++) res *= (25 - i) / (25 - i - minesCount);
    return parseFloat(res.toFixed(2));
  };

  const currentX = useMemo(() => getMult(gemsFound), [gemsFound, minesCount]);
  const nextX = useMemo(() => getMult(gemsFound + 1), [gemsFound, minesCount]);

  const resetBoard = useCallback(() => {
    setGrid(Array(25).fill(null).map((_, i) => ({ id: i, isMine: false, isOpened: false })));
    setGemsFound(0);
    setStatus('idle');
  }, []);

  const runAutoBot = async () => {
    if (selectedCells.length === 0 || isBotRunning) return;
    setIsBotRunning(true);
    let tempBalance = balance;

    for (let r = 0; r < autoRounds; r++) {
      if (tempBalance < bet) break;
      const mines = [];
      let m = 0;
      let tempMines = Array(25).fill(false);
      while(m < minesCount) {
        let idx = Math.floor(Math.random() * 25);
        if(!tempMines[idx]) { tempMines[idx] = true; m++; }
      }

      tempBalance -= bet;
      setBalance(tempBalance);
      setGrid(Array(25).fill(null).map((_, i) => ({ id: i, isMine: tempMines[i], isOpened: false })));
      setGemsFound(0);
      setStatus('playing');
      audio.play(400);

      let exploded = false;
      let localGems = 0;

      for (const cellIdx of selectedCells) {
        await new Promise(res => setTimeout(res, 150));
        if (tempMines[cellIdx]) {
          exploded = true;
          setShake(true); setTimeout(() => setShake(false), 500);
          setGrid(prev => prev.map((c, idx) => idx === cellIdx || c.isMine ? { ...c, isOpened: true } : c));
          audio.play(150, 'sawtooth', 0.4);
          setHistory(prev => [{ win: false, amount: bet, x: getMult(localGems) }, ...prev].slice(0, 10));
          break;
        } else {
          localGems++;
          setGemsFound(localGems);
          setGrid(prev => prev.map((c, idx) => idx === cellIdx ? { ...c, isOpened: true } : c));
          audio.play(500 + (localGems * 50));
        }
      }

      if (!exploded) {
        await new Promise(res => setTimeout(res, 300));
        const winX = getMult(localGems);
        const winAmt = Math.floor(bet * winX);
        tempBalance += winAmt;
        setBalance(tempBalance);
        audio.playWin();
        setHistory(prev => [{ win: true, amount: winAmt, x: winX }, ...prev].slice(0, 10));
      }
      setStatus('ended');
      await new Promise(res => setTimeout(res, 1200));
      resetBoard();
    }
    setIsBotRunning(false);
  };

  return (
    <div style={{ background: '#020205', minHeight: '100vh', display: 'flex', justifyContent: 'center', padding: '20px', color: '#fff' }}>
      <style>{`
        @keyframes shake { 0%, 100% { transform: translate(0,0); } 25% { transform: translate(-4px, 0); } 75% { transform: translate(4px, 0); } }
        .shake-effect { animation: shake 0.2s ease-in-out 0s 2; }
        .ant-segmented { background: #000 !important; padding: 4px; border: 1px solid #222; }
        .ant-segmented-item { color: #888 !important; font-weight: bold; }
        .ant-segmented-item-selected { background: #722ed1 !important; color: #fff !important; }
        .ant-input-number { background: #fff !important; border: none !important; border-radius: 8px !important; }
        .ant-input-number-input { color: #000 !important; font-weight: bold !important; }
      `}</style>

      <Card style={{ background: '#08080c', border: '1px solid #1a1a25', width: '100%', maxWidth: '1000px', borderRadius: '20px' }}>
        <Row gutter={[24, 24]}>
          <Col xs={24} md={9}>
            <Space direction="vertical" style={{ width: '100%' }} size="middle">
              <div style={{ background: '#111', padding: '15px', borderRadius: '12px', borderLeft: '4px solid #00ff96' }}>
                <Text style={{ color: '#888', fontSize: '11px' }}>БАЛАНС</Text>
                <div style={{ color: '#fff', fontSize: '24px', fontWeight: 'bold' }}>{balance.toLocaleString()} 🪙</div>
              </div>

              <div style={{ background: '#0c0c14', padding: '15px', borderRadius: '12px' }}>
                <Text style={{ color: '#00ff96', fontWeight: 'bold' }}>СТАВКА</Text>
                <InputNumber value={bet} onChange={v => setBet(v || 0)} style={{ width: '100%', margin: '5px 0' }} />
                <Text style={{ color: '#00ff96', fontWeight: 'bold', marginTop: '10px', display: 'block' }}>МИНЫ</Text>
                <Segmented block options={[1, 3, 5, 10, 24]} value={minesCount} onChange={v => setMinesCount(v as number)} />
              </div>

              <div style={{ background: '#0c0c14', padding: '15px', borderRadius: '12px', border: autoMode ? '1px solid #722ed1' : 'none' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '10px' }}>
                  <Space><Bot size={16} color="#722ed1"/><Text style={{ color: '#fff', fontWeight: 'bold' }}>АВТО-БОТ</Text></Space>
                  <Switch checked={autoMode} onChange={setAutoMode} disabled={isBotRunning} />
                </div>
                {autoMode && (
                  <>
                    <Text style={{ color: '#aaa', fontSize: '12px' }}>РАУНДЫ:</Text>
                    <div style={{ margin: '8px 0' }}>
                      <Segmented block options={[3, 5, 10, 15, 30]} value={autoRounds} onChange={v => setAutoRounds(v as number)} />
                    </div>
                    <Button block onClick={runAutoBot} loading={isBotRunning} style={{ background: '#722ed1', color: '#fff', border: 'none', fontWeight: 'bold', height: '40px' }}>НАЧАТЬ ЦИКЛ</Button>
                  </>
                )}
              </div>

              {status === 'playing' ? (
                <Button block onClick={() => {
                   const win = Math.floor(bet * currentX);
                   setBalance(b => b + win); audio.playWin();
                   setHistory(p => [{ win: true, amount: win, x: currentX }, ...p].slice(0, 10));
                   setStatus('ended');
                   setGrid(prev => prev.map(c => c.isMine ? { ...c, isOpened: true } : c));
                   setTimeout(resetBoard, 2000);
                }} style={{ height: '55px', background: '#00ff96', color: '#000', fontWeight: 'bold', fontSize: '16px' }}>ЗАБРАТЬ { (bet * currentX).toFixed(0) }</Button>
              ) : (
                <Button block onClick={() => {
                  if (balance < bet) return;
                  setBalance(b => b - bet);
                  let m = 0; let tempM = Array(25).fill(false);
                  while(m < minesCount) {
                    let idx = Math.floor(Math.random() * 25);
                    if(!tempM[idx]) { tempM[idx] = true; m++; }
                  }
                  setGrid(Array(25).fill(null).map((_, i) => ({ id: i, isMine: tempM[i], isOpened: false })));
                  setStatus('playing'); audio.play(400);
                }} disabled={isBotRunning || (autoMode && selectedCells.length === 0)} style={{ height: '55px', background: '#00ff96', color: '#000', fontWeight: 'bold', fontSize: '16px' }}>ИГРАТЬ</Button>
              )}
            </Space>
          </Col>

          <Col xs={24} md={15}>
            <div style={{ marginBottom: '15px', textAlign: 'center' }}>
              <Text style={{ color: '#00ff96', fontWeight: 'bold', fontSize: '18px' }}>СЛЕДУЮЩИЙ: x{nextX}</Text>
              <Progress percent={(gemsFound / (25 - minesCount)) * 100} showInfo={false} strokeColor="#00ff96" trailColor="#111" style={{ marginTop: '10px' }} />
            </div>

            <div className={shake ? 'shake-effect' : ''} style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: '10px', background: '#000', padding: '15px', borderRadius: '15px' }}>
              {grid.map((cell, i) => (
                <div key={i} onClick={() => {
                  if (autoMode) { if (!isBotRunning) setSelectedCells(p => p.includes(i) ? p.filter(x => x !== i) : [...p, i]); }
                  else if (status === 'playing' && !cell.isOpened) {
                    if (cell.isMine) {
                      setShake(true); setTimeout(() => setShake(false), 500);
                      setStatus('ended'); setGrid(prev => prev.map(c => c.isMine ? { ...c, isOpened: true } : c));
                      setHistory(p => [{ win: false, amount: bet, x: currentX }, ...p].slice(0, 10));
                      audio.play(150, 'sawtooth'); setTimeout(resetBoard, 2000);
                    } else {
                      setGemsFound(g => g + 1);
                      setGrid(prev => prev.map((c, idx) => idx === i ? { ...c, isOpened: true } : c));
                      audio.play(500 + (gemsFound * 50));
                    }
                  }
                }} style={{
                  aspectRatio: '1/1', borderRadius: '10px', display: 'flex', justifyContent: 'center', alignItems: 'center', cursor: 'pointer',
                  background: cell.isOpened ? (cell.isMine ? '#411' : '#131') : (selectedCells.includes(i) && autoMode ? '#1e1b4b' : '#121218'),
                  border: selectedCells.includes(i) && autoMode ? '2px solid #722ed1' : '1px solid #222', transition: '0.2s'
                }}>
                  {cell.isOpened ? (cell.isMine ? <Bomb size={24} color="#ff4d4f" /> : <Gem size={24} color="#00ff96" />) : (selectedCells.includes(i) && autoMode && <Target size={20} color="#722ed1" />)}
                </div>
              ))}
            </div>

            <div style={{ marginTop: '20px' }}>
               <Text style={{ color: '#555', fontSize: '12px', fontWeight: 'bold' }}>ПОСЛЕДНИЕ ИГРЫ</Text>
               <div style={{ display: 'flex', gap: '8px', marginTop: '8px', overflowX: 'auto' }}>
                  {history.map((h, idx) => (
                    <Tag key={idx} color={h.win ? 'green' : 'red'} style={{ borderRadius: '6px', border: 'none', background: h.win ? '#031' : '#311', padding: '4px 10px' }}>
                      {h.win ? `+${h.amount}` : `-${h.amount}`}
                    </Tag>
                  ))}
               </div>
            </div>
          </Col>
        </Row>
      </Card>
    </div>
  );
}