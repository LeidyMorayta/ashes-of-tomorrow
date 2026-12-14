// Datos públicos del juego (lo que los jugadores pueden ver).
// Lo secreto del DM (cicatrices, estilos de victoria, manual) NO está aquí:
// vive en _privado/contenido-dm.json y se importa a la base de datos del DM.

export const ATTRS = [
  { k: 'FUE', i: 'fist', n: 'Fuerza', d: 'Golpear fuerte, cargar, trepar' },
  { k: 'DES', i: 'feather', n: 'Destreza', d: 'Esquivar, sigilo, puntería' },
  { k: 'CON', i: 'heart', n: 'Constitución', d: 'Aguante, vida, resistir hambre y sed' },
  { k: 'INT', i: 'brain', n: 'Inteligencia', d: 'Recordar, investigar, fabricar' },
  { k: 'SAB', i: 'eye', n: 'Sabiduría', d: 'Intuición, percepción, resistir miedo' },
  { k: 'CAR', i: 'star', n: 'Carisma', d: 'Persuadir, mentir, liderar' },
];

export const ARRAY_STD = [15, 14, 13, 12, 10, 8];
export const modOf = (v) => Math.floor((Number(v) - 10) / 2);
export const fmtMod = (m) => (m >= 0 ? '+' + m : '−' + Math.abs(m));
export const PROF = 2; // bono de competencia fijo

export const SKILLS = [
  { n: 'Atletismo', a: 'FUE', d: 'Trepar, nadar, saltar, empujar, cargar' },
  { n: 'Acrobacias', a: 'DES', d: 'Equilibrio, volteretas, caer bien' },
  { n: 'Juego de manos', a: 'DES', d: 'Esconder o robar objetos' },
  { n: 'Sigilo', a: 'DES', d: 'Moverse sin ser visto ni oído' },
  { n: 'Historia de los Juegos', a: 'INT', d: 'Recordar tributos, arenas pasadas y trampas conocidas' },
  { n: 'Investigación', a: 'INT', d: 'Buscar pistas, deducir' },
  { n: 'Mecanismos', a: 'INT', d: 'Trampas, cerraduras, tecnología' },
  { n: 'Naturaleza', a: 'INT', d: 'Plantas, clima, terreno' },
  { n: 'Política', a: 'INT', d: 'Cómo funciona el Capitolio y quién manda' },
  { n: 'Trato con animales', a: 'SAB', d: 'Calmar o manejar criaturas' },
  { n: 'Perspicacia', a: 'SAB', d: 'Leer intenciones, detectar mentiras' },
  { n: 'Medicina', a: 'SAB', d: 'Tratar heridas y enfermedades' },
  { n: 'Percepción', a: 'SAB', d: 'Ver, oír, notar detalles' },
  { n: 'Supervivencia', a: 'SAB', d: 'Rastrear, orientarse, hallar agua y refugio' },
  { n: 'Engaño', a: 'CAR', d: 'Mentir, fingir, disfrazarse' },
  { n: 'Intimidación', a: 'CAR', d: 'Amenazar, imponerse' },
  { n: 'Interpretación', a: 'CAR', d: 'Actuar ante el público, entrevistas' },
  { n: 'Persuasión', a: 'CAR', d: 'Convencer, negociar' },
];

// Familias de oficio: lo mecánico que da el oficio del personaje.
export const FAMILIAS = {
  Combatiente: {
    ejemplos: 'soldado, cantero, minero', die: 10, saves: ['FUE', 'CON'], pick: 4,
    skills: ['Atletismo', 'Intimidación', 'Supervivencia', 'Percepción', 'Acrobacias', 'Medicina'],
    tricks: ['Segundo aliento', 'Ignorar el dolor', 'Carga', 'Guardia férrea', 'Coraza de adrenalina'],
  },
  Sigiloso: {
    ejemplos: 'contrabandista, tejedor, mensajero', die: 8, saves: ['DES', 'INT'], pick: 4,
    skills: ['Sigilo', 'Juego de manos', 'Engaño', 'Acrobacias', 'Percepción', 'Investigación'],
    tricks: ['Desaparecer', 'Golpe sucio', 'Distracción', 'Pies ligeros', 'Sombra fugaz'],
  },
  Cazador: {
    ejemplos: 'pescador, leñador, ganadero', die: 8, saves: ['FUE', 'DES'], pick: 4,
    skills: ['Supervivencia', 'Trato con animales', 'Percepción', 'Sigilo', 'Naturaleza', 'Acrobacias'],
    tricks: ['Marca de presa', 'Disparo certero', 'Silencio de bosque', 'Instinto', 'Trampa de lazo'],
  },
  Técnico: {
    ejemplos: 'ingeniero, electricista, mecánico', die: 8, saves: ['INT', 'CON'], pick: 4,
    skills: ['Mecanismos', 'Investigación', 'Juego de manos', 'Percepción', 'Naturaleza', 'Historia de los Juegos'],
    tricks: ['Trampa improvisada', 'Desarmar', 'Señuelo', 'Reparación de campo', 'Sobrecarga'],
  },
  Sanador: {
    ejemplos: 'médico, herbolario, agricultor', die: 8, saves: ['SAB', 'CON'], pick: 4,
    skills: ['Medicina', 'Naturaleza', 'Perspicacia', 'Supervivencia', 'Percepción', 'Persuasión'],
    tricks: ['Primeros auxilios', 'Antídoto', 'Diagnóstico', 'Calmar', 'Hierbas de emergencia'],
  },
  Líder: {
    ejemplos: 'estratega, estilista, capataz', die: 8, saves: ['CAR', 'SAB'], pick: 4,
    skills: ['Persuasión', 'Engaño', 'Perspicacia', 'Interpretación', 'Política', 'Intimidación'],
    tricks: ['Plan maestro', 'Golpe de efecto', 'Voz de mando', 'Mentira bonita', 'Discurso'],
  },
};
export const FAMILIA_NAMES = Object.keys(FAMILIAS);

// Trucos de Arena (1 uso por descanso corto). Borradores: edítalos a tu gusto.
export const TRUCOS = {
  'Segundo aliento': 'Recuperas PG igual a un cuarto de tus PG máximos (redondeo hacia arriba).',
  'Ignorar el dolor': 'Ignoras los efectos de una herida grave hasta el final de tu siguiente turno.',
  'Carga': 'Te mueves en línea recta hasta tu velocidad y golpeas: ataque con ventaja y empujas 1,5 m al objetivo.',
  'Guardia férrea': 'Hasta tu siguiente turno, tu CA sube +2.',
  'Desaparecer': 'Te escondes como acción adicional si hay cobertura.',
  'Golpe sucio': 'Daño extra (1d6) y el objetivo queda aturdido hasta el final de su siguiente turno.',
  'Distracción': 'Los enemigos cercanos miran a otro lado hasta el inicio de tu siguiente turno.',
  'Pies ligeros': 'Tu velocidad sube 3 m durante 1 minuto y no provocas ataques de oportunidad.',
  'Marca de presa': 'Ventaja en tus ataques contra un objetivo y sabes dónde está durante 1 hora.',
  'Disparo certero': 'Tiras dos veces un ataque a distancia y te quedas con el mejor resultado.',
  'Silencio de bosque': 'No dejas rastro durante 1 hora.',
  'Instinto': 'Preguntas al DM si hay un peligro inmediato cerca; responde con la verdad.',
  'Trampa improvisada': 'Con 10 minutos y materiales, armas una trampa sencilla.',
  'Desarmar': 'Neutralizas un mecanismo o trampa sencilla sin tirada.',
  'Señuelo': 'Alejas a un enemigo hacia el lugar que elijas mientras dure su interés.',
  'Reparación de campo': 'Restauras hasta 2 casillas de durabilidad de un objeto o arma.',
  'Primeros auxilios': 'Estabilizas y curas 1d8 + mod. Máximo 3 por día entre todo el grupo.',
  'Antídoto': 'Eliminas un veneno o infección leve.',
  'Diagnóstico': 'Sabes cuál es la herida grave o enfermedad de alguien y cómo tratarla.',
  'Calmar': 'Bajas 1 de Estrés a un aliado.',
  'Plan maestro': 'Dos aliados tienen ventaja en su próxima acción.',
  'Golpe de efecto': 'Tu acción llama la atención del público: el DM te da +1 de Atención.',
  'Voz de mando': 'Un aliado repite una tirada.',
  'Mentira bonita': 'Ventaja en un engaño.',
  'Coraza de adrenalina': 'Hasta el final de tu siguiente turno, todo el daño que recibes se reduce en 3.',
  'Sombra fugaz': 'Después de atacar sin ser visto, te mueves la mitad de tu velocidad sin provocar ataques de oportunidad.',
  'Trampa de lazo': 'En 1 minuto escondes una trampa de lazo: quien la pise queda inmovilizado hasta superar una prueba de FUE.',
  'Sobrecarga': 'Fuerzas un mecanismo o arma eléctrica: tu siguiente ataque con él hace +1d6 de daño.',
  'Hierbas de emergencia': 'Preparas un remedio que da 1d6 PG temporales a un aliado.',
  'Discurso': 'Terminas los efectos de miedo en tus aliados.',
};

// Distritos: solo rasgo (sin defectos, todo a la vista).
export const DISTRITOS = [
  null,
  { n: 1, name: 'Lujo', icon: 'gem', rasgo: 'Ventaja en Persuasión y Engaño con las élites.' },
  { n: 2, name: 'Armamento', icon: 'shield', rasgo: 'Competencia con 1 arma extra.' },
  { n: 3, name: 'Tecnología', icon: 'chip', rasgo: 'Ventaja con trampas y mecanismos; abre 1 panel por día.' },
  { n: 4, name: 'Pesca', icon: 'fish', rasgo: 'Nada a velocidad completa; ventaja en el agua.' },
  { n: 5, name: 'Energía', icon: 'bolt', rasgo: 'Detecta cables y corriente (ventaja en Percepción para eso).' },
  { n: 6, name: 'Transporte', icon: 'wheel', rasgo: '+3 m de velocidad; ventaja para orientarse.' },
  { n: 7, name: 'Madera', icon: 'tree', rasgo: 'Trepa sin tirada; ventaja en Sigilo en bosque.' },
  { n: 8, name: 'Textiles', icon: 'spool', rasgo: 'Fabrica vendas, redes y disfraces; ventaja al disfrazarse.' },
  { n: 9, name: 'Grano', icon: 'wheat', rasgo: 'Raciona mejor: el Hambre sube más lento.' },
  { n: 10, name: 'Ganado', icon: 'horns', rasgo: 'Calma animales; ventaja al rastrear.' },
  { n: 11, name: 'Agricultura', icon: 'leaf', rasgo: 'Identifica plantas comestibles y venenosas.' },
  { n: 12, name: 'Carbón', icon: 'pickaxe', rasgo: '+2 PG máximos; ve bien en penumbra.' },
];

export const HERIDAS = [
  { name: 'Cojera', effect: '−3 m de velocidad' },
  { name: 'Costillas rotas', effect: 'Desventaja en esfuerzo físico' },
  { name: 'Brazo inutilizado', effect: 'No puede usar las dos manos' },
  { name: 'Ceguera parcial', effect: 'Desventaja en Percepción visual y ataques a distancia' },
  { name: 'Infección', effect: 'Fatiga +1 por día hasta tratarla' },
  { name: 'Conmoción', effect: 'Desventaja en INT y SAB' },
];

export const GENEROS = ['Mujer', 'Hombre', 'No binario', 'Prefiero no decirlo'];

export const FACCIONES = ['Tributo', 'Capitolio', 'Agente de la Paz', 'Rebelde', 'Vigilante', 'Patrocinador', 'Civil', 'Mentor'];

export const STATUS = [
  { k: 'vivo', n: 'Vivo' },
  { k: 'inconsciente', n: 'Inconsciente' },
  { k: 'muerto', n: 'Caído (cañón)' },
];

export const MARCADORES = {
  hunger: { n: 'Hambre', icon: 'apple', max: 3, legend: ['Sin problema', 'Molestia', 'Desventaja en pruebas de habilidad', 'Desventaja en todo y no recupera PG al descansar'] },
  thirst: { n: 'Sed', icon: 'drop', max: 3, legend: ['Sin problema', 'Molestia', 'Desventaja en pruebas de habilidad', 'Desventaja en todo y no recupera PG al descansar'] },
  fatigue: { n: 'Fatiga', icon: 'moon', max: 3, legend: ['Sin problema', 'Molestia', 'Desventaja en pruebas de habilidad', 'Desventaja en todo y no recupera PG al descansar'] },
  stress: { n: 'Estrés', icon: 'pulse', max: 5, legend: ['Calma', '', '', 'Desventaja en SAB y CAR', 'Desventaja en salvaciones contra miedo', 'Pánico: pierde su acción'] },
};

// Hoja privada del jugador: lo que de verdad pasó (solo la ven el jugador y el DM).
export const PREGUNTAS = [
  { g: 'Tus Juegos', q: '¿Cómo era la arena y qué clima tenía?' },
  { g: 'Tus Juegos', q: '¿Cómo ganaste de verdad? ¿Por fuerza, ingenio, alianza, traición, huida o de otra forma?' },
  { g: 'Tus Juegos', q: '¿Quién te ayudó a sobrevivir y qué pasó con esa persona?' },
  { g: 'Tus Juegos', q: '¿A quién viste morir en tus Juegos, hayas intervenido o no? ¿Pudiste hacer algo?' },
  { g: 'Tus Juegos', q: '¿Cuál fue el momento en que estuviste más cerca de morir? ¿Qué lo causó?' },
  { g: 'Tus Juegos', q: '¿Qué hiciste que el público aplaudió y tú no puedes perdonarte?' },
  { g: 'Después', q: '¿Qué te pidió el Capitolio a cambio de dejarte vivir, y qué le diste?' },
  { g: 'Después', q: '¿Cómo es tu vida desde que ganaste?' },
  { g: 'Antes y ahora', q: '¿Qué aprendiste en tu oficio que te salvó dentro de la arena?' },
  { g: 'Antes y ahora', q: '¿Quién te espera en casa y con qué te amenazaron para asegurar tu obediencia?' },
  { g: 'Antes y ahora', q: '¿Por qué estás aquí otra vez: te ofreciste o te obligaron?' },
  { g: 'Antes y ahora', q: '¿Qué es lo único que no harías ni para salvarte?' },
  { g: 'Antes y ahora', q: '¿De qué tienes miedo, aparte de morir?' },
];

// ---------- cálculos ----------
export const familiaOf = (c) => FAMILIAS[c.familia] || null;

export function hpMaxOf(c) {
  if (c.hpMaxOverride != null && c.hpMaxOverride !== '') return Number(c.hpMaxOverride);
  const f = familiaOf(c);
  if (!f) return null;
  const con = c.attrs && c.attrs.CON != null ? modOf(c.attrs.CON) : 0;
  return (f.die === 10 ? 22 : 18) + 3 * con + (Number(c.district) === 12 ? 2 : 0);
}

export function effSaves(c) {
  const f = familiaOf(c);
  const out = {};
  if (f) f.saves.forEach((k) => (out[k] = true));
  Object.keys(c.saves || {}).forEach((k) => c.saves[k] && (out[k] = true));
  return out;
}

export function capacityOf(c, st) {
  if (st && st.capacityOverride != null && st.capacityOverride !== '') return Number(st.capacityOverride);
  const fue = c.attrs && c.attrs.FUE != null ? Number(c.attrs.FUE) : 10;
  return Math.round(5 + fue * 0.8);
}

export const weightOf = (items) => Math.round(items.reduce((s, i) => s + (Number(i.weight) || 0), 0) * 100) / 100;

export function defaultState(c) {
  return {
    ownerUid: c.ownerUid || null, hp: hpMaxOf(c) || 20, hunger: 0, thirst: 0, fatigue: 0, stress: 0,
    status: 'vivo', wounds: [], tricksUsed: {}, gloryUsed: false, capacityOverride: null, diedDay: null,
  };
}
