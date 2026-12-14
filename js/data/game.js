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
    tricks: ['Segundo aliento', 'Ignorar el dolor', 'Carga', 'Guardia férrea', 'Coraza de adrenalina', 'Golpe demoledor', 'Muro de escudos', 'Furia de la arena', 'Imparable'],
  },
  Sigiloso: {
    ejemplos: 'contrabandista, tejedor, mensajero', die: 8, saves: ['DES', 'INT'], pick: 4,
    skills: ['Sigilo', 'Juego de manos', 'Engaño', 'Acrobacias', 'Percepción', 'Investigación'],
    tricks: ['Desaparecer', 'Golpe sucio', 'Distracción', 'Pies ligeros', 'Sombra fugaz', 'Emboscada', 'Esfumarse', 'Fantasma', 'Maestro de sombras'],
  },
  Cazador: {
    ejemplos: 'pescador, leñador, ganadero', die: 8, saves: ['FUE', 'DES'], pick: 4,
    skills: ['Supervivencia', 'Trato con animales', 'Percepción', 'Sigilo', 'Naturaleza', 'Acrobacias'],
    tricks: ['Marca de presa', 'Disparo certero', 'Silencio de bosque', 'Instinto', 'Trampa de lazo', 'Flecha doble', 'Camuflaje natural', 'Cacería implacable', 'Tiro imposible'],
  },
  Técnico: {
    ejemplos: 'ingeniero, electricista, mecánico', die: 8, saves: ['INT', 'CON'], pick: 4,
    skills: ['Mecanismos', 'Investigación', 'Juego de manos', 'Percepción', 'Naturaleza', 'Historia de los Juegos'],
    tricks: ['Trampa improvisada', 'Desarmar', 'Señuelo', 'Reparación de campo', 'Sobrecarga', 'Mina casera', 'Intervenir señal', 'Obra maestra', 'Pulso eléctrico'],
  },
  Sanador: {
    ejemplos: 'médico, herbolario, agricultor', die: 8, saves: ['SAB', 'CON'], pick: 4,
    skills: ['Medicina', 'Naturaleza', 'Perspicacia', 'Supervivencia', 'Percepción', 'Persuasión'],
    tricks: ['Primeros auxilios', 'Antídoto', 'Diagnóstico', 'Calmar', 'Hierbas de emergencia', 'Cirugía de campo', 'Bálsamo duradero', 'Segunda oportunidad', 'Aura serena'],
  },
  Líder: {
    ejemplos: 'estratega, estilista, capataz', die: 8, saves: ['CAR', 'SAB'], pick: 4,
    skills: ['Persuasión', 'Engaño', 'Perspicacia', 'Interpretación', 'Política', 'Intimidación'],
    tricks: ['Plan maestro', 'Golpe de efecto', 'Voz de mando', 'Mentira bonita', 'Discurso', 'Inspirar', 'Táctica de grupo', 'Orden suprema', 'Carisma de campeón'],
  },
};
export const FAMILIA_NAMES = Object.keys(FAMILIAS);

// Trucos de Arena (1 uso por descanso corto). Borradores: edítalos a tu gusto.
// Cada truco tiene: descripción, versión mejorada y el nivel mínimo para verlo.
export const TRUCOS = {
  'Segundo aliento': 'Recuperas PG igual a un cuarto de tus PG máximos (redondeo hacia arriba).',
  'Ignorar el dolor': 'Ignoras los efectos de una herida grave hasta el final de tu siguiente turno.',
  'Carga': 'Te mueves en línea recta hasta tu velocidad y golpeas: ataque con ventaja y empujas 1,5 m al objetivo.',
  'Guardia férrea': 'Hasta tu siguiente turno, tu CA sube +2.',
  'Coraza de adrenalina': 'Hasta el final de tu siguiente turno, todo el daño que recibes se reduce en 3.',
  'Golpe demoledor': 'Tu siguiente ataque cuerpo a cuerpo hace +2d6 de daño. Si falla, no gastas el truco.',
  'Muro de escudos': 'Tú y un aliado adyacente tenéis cobertura media hasta tu siguiente turno.',
  'Furia de la arena': 'Durante 1 minuto tienes ventaja en ataques de FUE y resistes el daño de armas. Al terminar, sube 1 tu Fatiga.',
  'Imparable': 'Una vez por descanso, si caes a 0 PG te quedas en 1 PG.',
  'Desaparecer': 'Te escondes como acción adicional si hay cobertura.',
  'Golpe sucio': 'Daño extra (1d6) y el objetivo queda aturdido hasta el final de su siguiente turno.',
  'Distracción': 'Los enemigos cercanos miran a otro lado hasta el inicio de tu siguiente turno.',
  'Pies ligeros': 'Tu velocidad sube 3 m durante 1 minuto y no provocas ataques de oportunidad.',
  'Sombra fugaz': 'Después de atacar sin ser visto, te mueves la mitad de tu velocidad sin provocar ataques de oportunidad.',
  'Emboscada': 'Si el enemigo no te ha visto, tu primer ataque hace el doble de daño.',
  'Esfumarse': 'Reacción: cuando te atacan, te mueves 3 m sin provocar ataques y el ataque tiene desventaja.',
  'Fantasma': 'Durante 1 minuto los enemigos no pueden verte salvo que estén adyacentes.',
  'Maestro de sombras': 'Te escabulles entre coberturas: te mueves hasta 18 m sin ser visto si hay cobertura en el camino.',
  'Marca de presa': 'Ventaja en tus ataques contra un objetivo y sabes dónde está durante 1 hora.',
  'Disparo certero': 'Tiras dos veces un ataque a distancia y te quedas con el mejor resultado.',
  'Silencio de bosque': 'No dejas rastro durante 1 hora.',
  'Instinto': 'Preguntas al DM si hay un peligro inmediato cerca; responde con la verdad.',
  'Trampa de lazo': 'En 1 minuto escondes una trampa de lazo: quien la pise queda inmovilizado hasta superar una prueba de FUE.',
  'Flecha doble': 'Disparas dos veces en la misma acción contra el mismo objetivo.',
  'Camuflaje natural': 'En terreno natural te escondes sin tirada y tienes ventaja en Sigilo durante 1 hora.',
  'Cacería implacable': 'Durante 24 horas sabes la dirección y la distancia aproximada de una presa que ya hayas visto.',
  'Tiro imposible': 'Un disparo ignora la cobertura y, si impacta, es crítico.',
  'Trampa improvisada': 'Con 10 minutos y materiales, armas una trampa sencilla.',
  'Desarmar': 'Neutralizas un mecanismo o trampa sencilla sin tirada.',
  'Señuelo': 'Alejas a un enemigo hacia el lugar que elijas mientras dure su interés.',
  'Reparación de campo': 'Restauras hasta 2 casillas de durabilidad de un objeto o arma.',
  'Sobrecarga': 'Fuerzas un mecanismo o arma eléctrica: tu siguiente ataque con él hace +1d6 de daño.',
  'Mina casera': 'Con 10 minutos armas una mina: daña 2d6 a todos en 3 m cuando alguien la pisa.',
  'Intervenir señal': 'Interfieres un dispositivo electrónico (cámara, dron, panel) hasta por 1 hora.',
  'Obra maestra': 'Con 1 hora y materiales fabricas un objeto útil de calidad superior.',
  'Pulso eléctrico': 'Descarga: todos los dispositivos a 9 m dejan de funcionar y los enemigos reciben 2d8.',
  'Primeros auxilios': 'Estabilizas y curas 1d8 + mod. Máximo 3 por día entre todo el grupo.',
  'Antídoto': 'Eliminas un veneno o infección leve.',
  'Diagnóstico': 'Sabes cuál es la herida grave o enfermedad de alguien y cómo tratarla.',
  'Calmar': 'Bajas 1 de Estrés a un aliado.',
  'Hierbas de emergencia': 'Preparas un remedio que da 1d6 PG temporales a un aliado.',
  'Cirugía de campo': 'Tratas una herida grave: su efecto desaparece durante 1 día entero.',
  'Bálsamo duradero': 'Un aliado recupera 1d6 PG al inicio de cada uno de sus turnos durante 3 turnos.',
  'Segunda oportunidad': 'Un aliado a 0 PG se levanta con la mitad de sus PG máximos.',
  'Aura serena': 'Durante 1 minuto tus aliados cercanos tienen ventaja contra el miedo y suman 1d4 a sus salvaciones.',
  'Plan maestro': 'Dos aliados tienen ventaja en su próxima acción.',
  'Golpe de efecto': 'Tu acción llama la atención del público: el DM te da +1 de Atención.',
  'Voz de mando': 'Un aliado repite una tirada.',
  'Mentira bonita': 'Ventaja en un engaño.',
  'Discurso': 'Terminas los efectos de miedo en tus aliados.',
  'Inspirar': 'Un aliado suma 1d6 a su próxima tirada.',
  'Táctica de grupo': 'Tus aliados cercanos se mueven 3 m extra sin provocar ataques de oportunidad.',
  'Orden suprema': 'Un aliado realiza ya mismo una acción de ataque o ayuda extra.',
  'Carisma de campeón': 'Durante 1 hora los NPC neutrales te tratan como amigo y los enemigos dudan antes de atacarte.',
};
export const TRUCO_MEJORA = {
  'Segundo aliento': 'Recuperas un tercio de tus PG máximos en lugar de un cuarto.',
  'Ignorar el dolor': 'Ignoras los efectos de la herida hasta el final de la escena.',
  'Carga': 'Empujas 3 m en lugar de 1,5 m y el objetivo cae derribado.',
  'Guardia férrea': 'Tu CA sube +3 y un aliado adyacente gana +1.',
  'Coraza de adrenalina': 'La reducción de daño es 5 en lugar de 3.',
  'Golpe demoledor': 'Hace +3d6 de daño y rompe un escudo o armadura improvisada del objetivo.',
  'Muro de escudos': 'Alcanza a dos aliados y dura 1 minuto mientras no os mováis.',
  'Furia de la arena': 'Dura 1 minuto y no sufres la Fatiga al terminar.',
  'Imparable': 'Además recuperas 5 PG cuando ocurre.',
  'Desaparecer': 'Funciona con muy poca cobertura y te mueves hasta la mitad de tu velocidad al hacerlo.',
  'Golpe sucio': 'El daño extra es 2d6 en lugar de 1d6.',
  'Distracción': 'Dura hasta el final de tu siguiente turno y alcanza a enemigos a 9 m.',
  'Pies ligeros': 'La velocidad sube 6 m y dura 10 minutos.',
  'Sombra fugaz': 'Te mueves tu velocidad completa y puedes volver a esconderte.',
  'Emboscada': 'Además el objetivo no puede reaccionar hasta el final del turno.',
  'Esfumarse': 'Te mueves 6 m y puedes atravesar a los enemigos al hacerlo.',
  'Fantasma': 'Dura 10 minutos y atacar no lo rompe la primera vez.',
  'Maestro de sombras': 'Puedes llevarte a un aliado contigo.',
  'Marca de presa': 'Dura 8 horas y tus ataques contra la presa hacen +1d6.',
  'Disparo certero': 'Tiras tres veces y te quedas con el mejor resultado.',
  'Silencio de bosque': 'Dura 8 horas y cubre también a un aliado cercano.',
  'Instinto': 'Puedes preguntar dos cosas: si hay peligro y de qué dirección viene.',
  'Trampa de lazo': 'Se coloca en 1 turno y la prueba de FUE es más difícil.',
  'Flecha doble': 'Puedes repartir los dos disparos entre dos objetivos distintos.',
  'Camuflaje natural': 'Dura 8 horas y cubre a un aliado.',
  'Cacería implacable': 'Además tienes ventaja en las tiradas para alcanzarla.',
  'Tiro imposible': 'Además tiene el doble de alcance.',
  'Trampa improvisada': 'La trampa hace 2d6 de daño o inmoviliza, como prefieras.',
  'Desarmar': 'Puedes desarmar mecanismos complejos y quedarte con sus piezas.',
  'Señuelo': 'El señuelo dura 1 minuto y puede atraer a varios enemigos.',
  'Reparación de campo': 'Restauras hasta 4 casillas y arreglas objetos rotos.',
  'Sobrecarga': 'Hace +2d6 y desactiva un aparato enemigo durante 1 turno.',
  'Mina casera': 'Daña 3d6 en un radio de 4,5 m.',
  'Intervenir señal': 'Puedes tomar el control del aparato en lugar de solo apagarlo.',
  'Obra maestra': 'Tarda 10 minutos y puedes tener dos objetos así a la vez.',
  'Pulso eléctrico': 'El radio es de 18 m.',
  'Primeros auxilios': 'Curas 2d8 + mod. y el máximo por día sube a 5.',
  'Antídoto': 'Eliminas cualquier veneno o infección, incluso graves.',
  'Diagnóstico': 'Además sabes cuánto tiempo le queda sin tratamiento.',
  'Calmar': 'Bajas 2 de Estrés.',
  'Hierbas de emergencia': 'Da 2d6 PG temporales y alcanza a dos aliados.',
  'Cirugía de campo': 'La herida queda curada del todo.',
  'Bálsamo duradero': 'Recupera 1d8 PG durante 5 turnos.',
  'Segunda oportunidad': 'Se levanta con todos sus PG máximos.',
  'Aura serena': 'Dura 10 minutos y además bajas 1 de Estrés a todos.',
  'Plan maestro': 'Hasta cuatro aliados tienen ventaja.',
  'Golpe de efecto': 'Ganas +2 de Atención y un aliado tiene ventaja en su siguiente acción.',
  'Voz de mando': 'Dos aliados repiten una tirada, o uno suma +1d6.',
  'Mentira bonita': 'Ventaja y nadie sospecha de ti hasta pasados unos minutos.',
  'Discurso': 'Además bajas 1 de Estrés a tus aliados y tienen ventaja en su siguiente salvación.',
  'Inspirar': 'Suma 1d8 y alcanza a dos aliados.',
  'Táctica de grupo': 'Se mueven 6 m extra.',
  'Orden suprema': 'El aliado además puede moverse su velocidad.',
  'Carisma de campeón': 'Dura 1 día entero.',
};
export const TRUCO_NIVEL = {
  'Golpe demoledor': 5,
  'Muro de escudos': 5,
  'Furia de la arena': 10,
  'Imparable': 10,
  'Emboscada': 5,
  'Esfumarse': 5,
  'Fantasma': 10,
  'Maestro de sombras': 10,
  'Flecha doble': 5,
  'Camuflaje natural': 5,
  'Cacería implacable': 10,
  'Tiro imposible': 10,
  'Mina casera': 5,
  'Intervenir señal': 5,
  'Obra maestra': 10,
  'Pulso eléctrico': 10,
  'Cirugía de campo': 5,
  'Bálsamo duradero': 5,
  'Segunda oportunidad': 10,
  'Aura serena': 10,
  'Inspirar': 5,
  'Táctica de grupo': 5,
  'Orden suprema': 10,
  'Carisma de campeón': 10,
};

// ---------- niveles y progreso de trucos ----------
export const BASE_TRICKS = 3;      // trucos con los que se empieza (nivel 3)
export const MAX_TRICKS = 6;       // tope de trucos aprendidos
export const START_LEVEL = 3;
export const levelOf = (c) => Math.max(1, Number(c && c.level) || START_LEVEL);
// ---------- tabla de premios por nivel (la edita el DM en la pestaña "Niveles") ----------
// hp: PG máximos extra · skills: habilidades extra que puede elegir · attr: puntos de característica que el DM reparte
// prof: sube el bono de competencia · trick: una elección (truco nuevo O mejora de uno que ya tiene)
export const DEFAULT_REWARDS = [
  { lvl: 4, hp: 0, skills: 0, attr: 1, prof: 0, trick: false, note: '' },
  { lvl: 5, hp: 0, skills: 0, attr: 0, prof: 0, trick: true, note: '' },
  { lvl: 6, hp: 3, skills: 0, attr: 0, prof: 0, trick: false, note: '' },
  { lvl: 7, hp: 0, skills: 1, attr: 0, prof: 0, trick: false, note: '' },
  { lvl: 8, hp: 0, skills: 0, attr: 1, prof: 0, trick: false, note: '' },
  { lvl: 9, hp: 3, skills: 0, attr: 0, prof: 1, trick: false, note: '' },
  { lvl: 10, hp: 0, skills: 0, attr: 0, prof: 0, trick: true, note: '' },
  { lvl: 11, hp: 3, skills: 0, attr: 0, prof: 0, trick: false, note: '' },
  { lvl: 12, hp: 0, skills: 1, attr: 0, prof: 0, trick: false, note: '' },
  { lvl: 13, hp: 0, skills: 0, attr: 1, prof: 0, trick: false, note: '' },
  { lvl: 14, hp: 3, skills: 0, attr: 0, prof: 0, trick: false, note: '' },
  { lvl: 15, hp: 0, skills: 0, attr: 0, prof: 0, trick: true, note: '' },
  { lvl: 16, hp: 0, skills: 0, attr: 1, prof: 0, trick: false, note: '' },
  { lvl: 17, hp: 3, skills: 0, attr: 0, prof: 0, trick: false, note: '' },
  { lvl: 18, hp: 0, skills: 1, attr: 0, prof: 0, trick: false, note: '' },
  { lvl: 19, hp: 3, skills: 0, attr: 0, prof: 0, trick: false, note: '' },
  { lvl: 20, hp: 0, skills: 0, attr: 1, prof: 0, trick: true, note: '' },
];
let REWARD_TABLE = DEFAULT_REWARDS;
export const normalizeRewards = (rows) => (Array.isArray(rows) && rows.length
  ? rows.map((r) => ({
    lvl: Number(r.lvl) || 0, hp: Number(r.hp) || 0, skills: Number(r.skills) || 0, attr: Number(r.attr) || 0,
    prof: Number(r.prof) || 0, trick: !!r.trick, note: String(r.note || ''),
  })).filter((r) => r.lvl > 0).sort((a, b) => a.lvl - b.lvl)
  : DEFAULT_REWARDS);
export const setRewardTable = (rows) => { REWARD_TABLE = normalizeRewards(rows); };
export const getRewardTable = () => REWARD_TABLE;
// Lo acumulado hasta un nivel (incluido).
export function gainsAt(level) {
  const g = { hp: 0, skills: 0, attr: 0, prof: 0, trick: 0 };
  REWARD_TABLE.filter((r) => r.lvl <= level).forEach((r) => {
    g.hp += r.hp; g.skills += r.skills; g.attr += r.attr; g.prof += r.prof; if (r.trick) g.trick += 1;
  });
  return g;
}
export const picksAt = (level) => gainsAt(level).trick;
export const rewardRow = (level) => REWARD_TABLE.find((r) => r.lvl === level) || null;
export const nextTrickLevel = (level) => { const r = REWARD_TABLE.find((x) => x.trick && x.lvl > level); return r ? r.lvl : null; };
export function rewardText(r) {
  if (!r) return 'Nada especial.';
  const p = [];
  if (r.hp) p.push(`+${r.hp} PG máximos`);
  if (r.skills) p.push(`${r.skills} habilidad${r.skills > 1 ? 'es' : ''} extra`);
  if (r.attr) p.push(`+${r.attr} a una característica (la reparte el DM)`);
  if (r.prof) p.push(`bono de competencia +${r.prof}`);
  if (r.trick) p.push('una elección de truco (nuevo o mejora)');
  if (r.note) p.push(r.note);
  return p.length ? p.join(' · ') : 'Nada especial.';
}
// Un truco mejorado se guarda con un "+" al final del nombre.
export const isUp = (t) => String(t).endsWith('+');
export const baseTrick = (t) => (isUp(t) ? String(t).slice(0, -1) : String(t));
export const upTrick = (t) => baseTrick(t) + '+';
export const trickLevel = (t) => TRUCO_NIVEL[baseTrick(t)] || 3;
export const trickPool = (f, level) => (f ? f.tricks.filter((t) => trickLevel(t) <= level) : []);
export const nextUnlock = (f, level) => {
  if (!f) return null;
  const higher = f.tricks.map(trickLevel).filter((n) => n > level);
  return higher.length ? Math.min(...higher) : null;
};
export const profOf = (c) => PROF + gainsAt(levelOf(c)).prof;
export function trickProgress(c) {
  const lvl = levelOf(c); const tr = c.tricks || [];
  const ups = tr.filter(isUp).length;
  const used = Math.max(0, tr.length - BASE_TRICKS) + ups;
  return { level: lvl, picks: picksAt(lvl), used, left: picksAt(lvl) - used, count: tr.length, ups };
}

// ---------- características con el bono que pone el DM ----------
export const attrBonusOf = (c, k) => Number(c && c.attrBonus && c.attrBonus[k]) || 0;
export const attrTotal = (c, k) => (c && c.attrs && c.attrs[k] != null ? Number(c.attrs[k]) + attrBonusOf(c, k) : null);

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
export const skillPicksOf = (c) => { const f = FAMILIAS[c.familia]; return f ? Math.min(f.skills.length, f.pick + gainsAt(levelOf(c)).skills) : 0; };

export function hpMaxOf(c) {
  if (c.hpMaxOverride != null && c.hpMaxOverride !== '') return Number(c.hpMaxOverride);
  const f = familiaOf(c);
  if (!f) return null;
  const con = attrTotal(c, 'CON') != null ? modOf(attrTotal(c, 'CON')) : 0;
  return (f.die === 10 ? 22 : 18) + 3 * con + (Number(c.district) === 12 ? 2 : 0) + gainsAt(levelOf(c)).hp;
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
  const fue = attrTotal(c, 'FUE') != null ? attrTotal(c, 'FUE') : 10;
  return Math.round(5 + fue * 0.8);
}

export const weightOf = (items) => Math.round(items.reduce((s, i) => s + (Number(i.weight) || 0), 0) * 100) / 100;

export function defaultState(c) {
  return {
    ownerUid: c.ownerUid || null, hp: hpMaxOf(c) || 20, hunger: 0, thirst: 0, fatigue: 0, stress: 0,
    status: 'vivo', wounds: [], tricksUsed: {}, gloryUsed: false, capacityOverride: null, diedDay: null,
  };
}
