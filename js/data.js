// Showroom data. `config` drives both the generated images (tools/render.html) and the live 3D.

export const DEALER = {
  name: 'Premier Line Motors',
  phone: '(201) 625-0077',
  phoneHref: 'tel:+12016250077',
  email: 'info@premierlinemotors.com',
  address: '623–625 River Street, Paterson, NJ 07524',
  mapsQuery: '623–625 River Street, Paterson, NJ 07524',
};

// The vehicle on display: a real unit of the dealership, modelled in 3D from its own photos
// (car-grand-cherokee.js). It carries no price on purpose. `stock` ties it to its page in the
// inventory; if the unit is sold or withdrawn, the display stays and the button leads to the catalog.
export const SHOWCASE = [
  {
    id: 'jeep-grand-cherokee', stock: 'PL-297549', year: 2020, make: 'Jeep', model: 'Grand Cherokee', trim: 'Limited 4x4',
    config: { type: 'grandCherokee', rim: 'grandCherokee', rimFinish: 'silver' },
  },
];

// Factory figures of the 2020 Grand Cherokee 4x4 with the 3.6L V6, this unit's engine (VIN digit 8: G).
export const SHOWROOM = [
  {
    id: 'jeep-grand-cherokee', label: 'Grand Cherokee',
    stats: [{ k: 'hp', v: 295, max: 400 }, { k: 'tow', v: 6200, max: 8000 }, { k: 'gears', v: 8, max: 10 }],
    paints: [{ en: 'Slate Blue', es: 'Azul pizarra', color: '#43546c' }],
  },
];

export const CATEGORIES = [
  { id: 'suv' },
  { id: 'truck' },
  { id: 'sedan' },
  { id: 'coupe' },
  { id: 'electric' },
  { id: 'hatch' },
];

export const SPOTLIGHT = { id: 'jeep-grand-cherokee', frames: 36 };

// Inventory comes from Neon. The vehicle above is only the 3D display.
export let INVENTORY_ERROR = false;
try { const r=await fetch('/api/site',{cache:'no-store'}); if(r.ok){const d=await r.json();Object.assign(DEALER,{name:d.name,phone:d.phone,phoneHref:'tel:'+d.phoneNumber,email:d.email,address:d.address+', '+d.city});} } catch {}
export const INVENTORY = await fetch('/api/inventory', {cache:'no-store'})
  .then(r=>{if(!r.ok)throw new Error('Inventory unavailable');return r.json();})
  .then(data=>{if(!Array.isArray(data))throw new Error('Invalid inventory');return data;})
  .catch(()=>{INVENTORY_ERROR=true;return [];});
