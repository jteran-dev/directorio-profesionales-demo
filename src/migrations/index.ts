import * as migration_20261110_151645_inicial from './20261110_151645_inicial';
import * as migration_20261112_071120_quitar_plantilla from './20261112_071120_quitar_plantilla';
import * as migration_20261112_071513_paginas_editables from './20261112_071513_paginas_editables';
import * as migration_20261130_145332_reservas from './20261130_145332_reservas';
import * as migration_20261130_164146_membresias from './20261130_164146_membresias';
import * as migration_20261208_042827_textos_por_defecto from './20261208_042827_textos_por_defecto';
import * as migration_20261209_023259_whatsapp_por_defecto from './20261209_023259_whatsapp_por_defecto';
import * as migration_20261209_031747_calendario_personal from './20261209_031747_calendario_personal';

export const migrations = [
  {
    up: migration_20261110_151645_inicial.up,
    down: migration_20261110_151645_inicial.down,
    name: '20261110_151645_inicial',
  },
  {
    up: migration_20261112_071120_quitar_plantilla.up,
    down: migration_20261112_071120_quitar_plantilla.down,
    name: '20261112_071120_quitar_plantilla',
  },
  {
    up: migration_20261112_071513_paginas_editables.up,
    down: migration_20261112_071513_paginas_editables.down,
    name: '20261112_071513_paginas_editables',
  },
  {
    up: migration_20261130_145332_reservas.up,
    down: migration_20261130_145332_reservas.down,
    name: '20261130_145332_reservas',
  },
  {
    up: migration_20261130_164146_membresias.up,
    down: migration_20261130_164146_membresias.down,
    name: '20261130_164146_membresias',
  },
  {
    up: migration_20261208_042827_textos_por_defecto.up,
    down: migration_20261208_042827_textos_por_defecto.down,
    name: '20261208_042827_textos_por_defecto',
  },
  {
    up: migration_20261209_023259_whatsapp_por_defecto.up,
    down: migration_20261209_023259_whatsapp_por_defecto.down,
    name: '20261209_023259_whatsapp_por_defecto',
  },
  {
    up: migration_20261209_031747_calendario_personal.up,
    down: migration_20261209_031747_calendario_personal.down,
    name: '20261209_031747_calendario_personal'
  },
];
