/* Registro de piezas: une el id del catálogo (catalogo/<tipo>/<Id>.json) con su componente de React.
 *
 * Para agregar una pieza nueva:
 *   1. Crea el componente en remotion-app/src/templates/ (o escenarios/, personajes/, etc.)
 *   2. Impórtalo aquí y agrégalo al objeto PIEZAS con el MISMO id que su JSON.
 *   3. Crea su ficha en catalogo/<tipo>/<Id>.json
 *   4. Corre `npm run catalogo` para revisar que todo cuadre.
 */
import type { ComponentType } from 'react';
import { HookTexto } from '../templates/HookTexto';
import { StatBig } from '../templates/StatBig';
import { MoneyCounter } from '../templates/MoneyCounter';
import { Comparativa } from '../templates/Comparativa';
import { ListaNumerada } from '../templates/ListaNumerada';
import { Dashboard } from '../templates/Dashboard';
import { ConteoRegresivo } from '../templates/ConteoRegresivo';
import { QuoteEditorial } from '../templates/QuoteEditorial';
import { NotificationStack } from '../templates/NotificationStack';
import { MockupWhatsApp } from '../templates/MockupWhatsApp';
import { Testimonio } from '../templates/Testimonio';
import { PricingCard } from '../templates/PricingCard';
import { CalendarBooking } from '../templates/CalendarBooking';
import { PhoneTilt } from '../templates/PhoneTilt';
import { CTAFinal } from '../templates/CTAFinal';
import { BarrasComparacion } from '../templates/BarrasComparacion';
import { ReciboAnimado } from '../templates/ReciboAnimado';
import { Producto } from '../templates/Producto';

// Estilo Tech UI oscuro
import { VentanaApp } from '../estilos/techui/VentanaApp';
import { BarrasDuelo } from '../estilos/techui/BarrasDuelo';
import { OrbitaAgentes } from '../estilos/techui/OrbitaAgentes';
import { TerminalComando } from '../estilos/techui/TerminalComando';
import { Cronometro } from '../estilos/techui/Cronometro';
import { AbanicoTarjetas } from '../estilos/techui/AbanicoTarjetas';
import { ListaTareas } from '../estilos/techui/ListaTareas';
import { PolaroidCierre } from '../estilos/techui/PolaroidCierre';
import { TarjetaTitulo } from '../estilos/techui/TarjetaTitulo';
import { CodigoBloqueado } from '../estilos/techui/CodigoBloqueado';

// Estilo Periodismo de datos neón
import { TituloCapitulo } from '../estilos/noticias/TituloCapitulo';
import { EdificioSilueta } from '../estilos/noticias/EdificioSilueta';
import { Periodico } from '../estilos/noticias/Periodico';
import { GraficaLinea } from '../estilos/noticias/GraficaLinea';
import { BarrasNeon } from '../estilos/noticias/BarrasNeon';
import { ReporteLupa } from '../estilos/noticias/ReporteLupa';
import { Medidor } from '../estilos/noticias/Medidor';
import { CifraNeon } from '../estilos/noticias/CifraNeon';
import { Personaje } from '../estilos/noticias/Personaje';
import { Declaracion } from '../estilos/noticias/Declaracion';
import { MapaNoticia } from '../estilos/noticias/MapaNoticia';
import { FlechaCambio } from '../estilos/noticias/FlechaCambio';
import { UltimaHora } from '../estilos/noticias/UltimaHora';
import { FuenteNoticia } from '../estilos/noticias/FuenteNoticia';
import { LineaTiempo } from '../estilos/noticias/LineaTiempo';

// Looks 2D: Bauhaus, Memphis, Synthwave, tipografía cinética
import { Portada } from '../estilos/looks/Portada';
import { Dato } from '../estilos/looks/Dato';
import { Lista } from '../estilos/looks/Lista';
import { TextoCinetico } from '../estilos/looks/TextoCinetico';

// Estilo Pizarrón con mascota (Chispa)
import { PizarronClase } from '../estilos/pizarron/PizarronClase';
import { MascotaHabla } from '../estilos/pizarron/MascotaHabla';
import { MariposaHabla } from '../estilos/documental/MariposaHabla';

// Personajes 2D por partes (vectorial, cartoon, kurzgesagt, comic)
import { EscenaPersonajes } from '../estilos/personas/EscenaPersonajes';
import { VinetaComic } from '../estilos/personas/VinetaComic';

// Mundo ilustrado con cámara
import { MundoCorte } from '../estilos/mundo/MundoCorte';

// Estilo isométrico
import { MundoIso } from '../estilos/iso/MundoIso';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
// 3D (modelos low poly CC0)
import { Mundo3D } from '../estilos/tres/Mundo3D';
import { Cine3D } from '../estilos/cine/Cine3D';
// Bibliotecas (íconos, caras, personitas)
import { Objetos } from '../recursos/Objetos';
import { QuePrefieres } from '../estilos/historias/QuePrefieres';
import { AcertijoReglas, CuentaRegresiva, RespondeComentario } from '../estilos/acertijo/Acertijo';
import { CelularCine, MapaNoche, PersonaCine, EleccionAB, PantallaDividida } from '../estilos/cine2d/Cine';
import { PreguntaRapida, CartelNivel, SigueElVaso, VasosArriba, MedidorRanking } from '../estilos/retos/Retos';
import { EscenaSombra } from '../estilos/sombra/Sombra';
// Documental de ciencia
import { FichaEspecie } from '../estilos/documental/FichaEspecie';
import { CorteTierra } from '../estilos/documental/CorteTierra';
import { Recorrido } from '../estilos/documental/Recorrido';
import { MarAtardecer } from '../escenarios/MarAtardecer';
import { RelojArena } from '../escenarios/RelojArena';
import { PlanetaTierra } from '../escenarios/PlanetaTierra';
import { Velocimetro } from '../escenarios/Velocimetro';
import { ManoCuerda } from '../escenarios/ManoCuerda';
import { PopaBarco } from '../escenarios/PopaBarco';
import { CieloNubes } from '../escenarios/CieloNubes';
import { MuelleMarea } from '../escenarios/MuelleMarea';
import { BarcoCorte } from '../escenarios/BarcoCorte';
import { RadioBarco } from '../escenarios/RadioBarco';
import { CurvaHorizonte } from '../escenarios/CurvaHorizonte';
import { CorteMar } from '../escenarios/CorteMar';
import { Toma3D } from '../escenarios/Toma3D';
import { OlaCorte } from '../escenarios/OlaCorte';
import { CitaCuaderno } from '../estilos/documental/CitaCuaderno';
// Diagramas vistos desde arriba (caricatura plana)
import { DiagramaCenital } from '../estilos/diagramas/DiagramaCenital';
import { Microbios } from '../estilos/diagramas/Microbios';
import { ClipJuego } from '../estilos/clips/ClipJuego';
import { CapituloYT } from '../estilos/clips/CapituloYT';
import { MiniaturaYT } from '../estilos/clips/MiniaturaYT';
import { FinalYT } from '../estilos/clips/FinalYT';
import { EscenaMonitos } from '../estilos/monitos/EscenaMonitos';
import { Diapositiva } from '../estilos/curso/Diapositiva';
import { Pantalla } from '../estilos/curso/Pantalla';

export const PIEZAS: Record<string, ComponentType<any>> = {
  HookTexto,
  StatBig,
  MoneyCounter,
  Comparativa,
  ListaNumerada,
  Dashboard,
  ConteoRegresivo,
  QuoteEditorial,
  NotificationStack,
  MockupWhatsApp,
  Testimonio,
  PricingCard,
  CalendarBooking,
  PhoneTilt,
  CTAFinal,
  BarrasComparacion,
  ReciboAnimado,
  Producto,
  VentanaApp,
  BarrasDuelo,
  OrbitaAgentes,
  TerminalComando,
  Cronometro,
  AbanicoTarjetas,
  ListaTareas,
  PolaroidCierre,
  TarjetaTitulo,
  CodigoBloqueado,
  TituloCapitulo,
  EdificioSilueta,
  Periodico,
  GraficaLinea,
  BarrasNeon,
  ReporteLupa,
  Medidor,
  CifraNeon,
  Personaje,
  MapaNoticia,
  FlechaCambio,
  UltimaHora,
  FuenteNoticia,
  LineaTiempo,
  Declaracion,
  Portada,
  Dato,
  Lista,
  TextoCinetico,
  PizarronClase,
  MascotaHabla,
  MariposaHabla,
  EscenaPersonajes,
  VinetaComic,
  MundoCorte,
  MundoIso,
  Mundo3D,
  Cine3D,
  Objetos,
  QuePrefieres,
  AcertijoReglas,
  CuentaRegresiva,
  RespondeComentario,
  CelularCine,
  MapaNoche,
  PersonaCine,
  EleccionAB,
  PantallaDividida,
  PreguntaRapida,
  CartelNivel,
  SigueElVaso,
  VasosArriba,
  MedidorRanking,
  EscenaSombra,
  FichaEspecie,
  CorteTierra,
  Recorrido,
  MarAtardecer,
  RelojArena,
  PlanetaTierra,
  Velocimetro,
  ManoCuerda,
  PopaBarco,
  CieloNubes,
  MuelleMarea,
  BarcoCorte,
  RadioBarco,
  CurvaHorizonte,
  CorteMar,
  Toma3D,
  OlaCorte,
  CitaCuaderno,
  DiagramaCenital,
  Microbios,
  ClipJuego,
  CapituloYT,
  MiniaturaYT,
  FinalYT,
  EscenaMonitos,
  Diapositiva,
  Pantalla,
};
