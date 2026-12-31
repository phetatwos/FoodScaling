export const UNITS = ['oz', 'ml', 'lb:oz', 'g', 'fl oz'] as const; // index = scale's unit code
export type Unit = (typeof UNITS)[number];

export interface ScaleEvents {
  weight(grams: number, stable: boolean): void;
  unit(unit: Unit): void;
  disconnect(): void;
}

export class Scale {
  private command?: BluetoothRemoteGATTCharacteristic;
  constructor(private events: ScaleEvents) {}

  /** Must be called from a tap or click. */
  async connect(): Promise<void> {
    const device = await navigator.bluetooth.requestDevice({
      filters: [{ namePrefix: 'ES-SNG01' }],
      optionalServices: [0x1a10],
    });
    device.addEventListener('gattserverdisconnected', () => this.events.disconnect(), { once: true });
    const server = await device.gatt!.connect();
    const service = await server.getPrimaryService(0x1a10);
    this.command = await service.getCharacteristic(0x1a11);
    const data = await service.getCharacteristic(0x1a12);
    data.addEventListener('characteristicvaluechanged', () => this.parse(data.value!));
    await data.startNotifications();
  }

  tare() { return this.send(0x97, 0x01); }
  setUnit(unit: Unit) { return this.send(0x93, UNITS.indexOf(unit)); }

  private async send(cmd: number, value: number): Promise<void> {
    if (!this.command) throw new Error('Scale is not connected');
    const frame = [0x55, 0xaa, cmd, 0x00, 0x01, value];
    frame.push(frame.reduce((a, b) => a + b, 0) & 0xff);
    await this.command.writeValueWithResponse(new Uint8Array(frame));
  }

  // Frame: 55 AA cmd lenHi lenLo payload... checksum
  private parse(view: DataView): void {
    const b = new Uint8Array(view.buffer, view.byteOffset, view.byteLength);
    for (let i = 0; i + 6 <= b.length; ) {
      if (b[i] !== 0x55 || b[i + 1] !== 0xaa) { i++; continue; }
      const cmd = b[i + 2];
      const len = (b[i + 3] << 8) | b[i + 4];
      const end = i + 5 + len;
      if (end >= b.length) return;
      const sum = b.slice(i, end).reduce((a, x) => a + x, 0) & 0xff;
      if (sum === b[end]) {
        const p = b.slice(i + 5, end);
        if ((cmd === 0x14 || cmd === 0x10) && len === 4) {
          this.events.weight(new DataView(p.buffer).getInt32(0), cmd === 0x10);
        } else if (cmd === 0x13 && p[0] < UNITS.length) this.events.unit(UNITS[p[0]]);
        else if (cmd === 0x1c && p[1] < UNITS.length) this.events.unit(UNITS[p[1]]);
      }
      i = end + 1;
    }
  }
}
