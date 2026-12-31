import { $ } from './common';
import { Scale, UNITS } from '../core/scale';
const unit = $<HTMLSelectElement>('scale-page-unit');
const tare = $<HTMLButtonElement>('scale-page-tare');
const say = (t: string) => { $('scale-page-status').textContent = t; };
const fail = (e: Error) => say(`Failed: ${e.message}`);
const connected = (on: boolean) => { tare.disabled = unit.disabled = !on; };
UNITS.forEach((u, i) => unit.add(new Option(u, String(i))));
const scale = new Scale({
  weight(g, stable) { $('scale-page-weight').textContent = `${g} g`; say(stable ? 'Stable' : 'Measuring…'); },
  unit(code) { unit.value = String(UNITS.indexOf(code as never)); },
  disconnect() { connected(false); say('Disconnected'); },
});
$('scale-page-connect').onclick = async () => {
  try {
    if (!navigator.bluetooth) throw new Error('This browser has no Web Bluetooth');
    await scale.connect(); connected(true); say('Connected');
  } catch (e) { fail(e as Error); }
};
tare.onclick = () => scale.tare().catch(fail);
unit.onchange = () => scale.setUnit(UNITS[Number(unit.value)]).catch(fail);
