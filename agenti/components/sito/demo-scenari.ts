/**
 * Copioni della demo in apertura. Sono preparati a mano, a partire dal profilo di attività
 * di esempio: mostrano cosa fa Clarillo, non sono risposte generate in tempo reale.
 */
export type Passo = {
  tipo: "arrivo" | "contatti" | "profilo" | "regola" | "agenda" | "lingua" | "scrive";
  testo: string;
  dettaglio: string;
};

export type Scenario = {
  id: string;
  etichetta: string; // il bottone che il visitatore tocca
  cliente: string;
  ora: string;
  messaggio: string;
  passi: Passo[];
  risposta: string;
  scheda: { bisogno: string; fase: string; ricontatto: string };
  proposta: string;
  esito: string;
};

export type Attivita = {
  id: string;
  settore: string;
  nome: string;
  luogo: string;
  scenari: Scenario[];
};

export const ATTIVITA: Attivita[] = [
  {
    id: "elettricista",
    settore: "Elettricista",
    nome: "Volt Service",
    luogo: "Perugia",
    scenari: [
      {
        id: "guasto",
        etichetta: "È saltata la corrente in casa",
        cliente: "Sara Mancini",
        ora: "21:58",
        messaggio: "Buonasera, è saltata la corrente in tutta casa e il salvavita non si riarma. Potete venire stasera?",
        passi: [
          { tipo: "arrivo", testo: "Messaggio ricevuto", dettaglio: "21:58, sei a cena" },
          { tipo: "contatti", testo: "Cerca nei contatti", dettaglio: "Sara Mancini: cliente dal 2024" },
          { tipo: "profilo", testo: "Legge i tuoi servizi", dettaglio: "Pronto intervento serale: 60 € di uscita" },
          { tipo: "regola", testo: "Rispetta le tue regole", dettaglio: "Urgenze: avvisare subito Gianni" },
          { tipo: "scrive", testo: "Scrive la risposta", dettaglio: "in 1,6 secondi" },
        ],
        risposta:
          "Buonasera Sara, sono l'assistente virtuale di Volt Service. Per sicurezza non apra il quadro elettrico. Il pronto intervento serale costa 60 € di uscita più il lavoro: avviso subito Gianni, che la richiama entro un quarto d'ora. È all'indirizzo di via Pellini?",
        scheda: { bisogno: "Casa senza corrente, salvavita", fase: "Urgente", ricontatto: "Entro 15 minuti" },
        proposta: "Sara è senza corrente e aspetta una chiamata: la richiami tu? Il numero è pronto.",
        esito: "Fatto: Sara sa che la richiami a breve",
      },
      {
        id: "impianto",
        etichetta: "Quanto costa rifare l'impianto?",
        cliente: "Luca Fabbri",
        ora: "12:40",
        messaggio: "Salve, devo rifare l'impianto elettrico di un appartamento di 90 m² a Ponte San Giovanni. Più o meno quanto costa?",
        passi: [
          { tipo: "arrivo", testo: "Messaggio ricevuto", dettaglio: "12:40, sei su un cantiere" },
          { tipo: "profilo", testo: "Legge il tuo listino", dettaglio: "Rifacimento impianto: 70-90 € al m²" },
          { tipo: "regola", testo: "Rispetta le tue regole", dettaglio: "Prezzo finale solo dopo il sopralluogo" },
          { tipo: "agenda", testo: "Guarda l'agenda", dettaglio: "Liberi: martedì 9:00, giovedì 14:30" },
          { tipo: "scrive", testo: "Scrive la risposta", dettaglio: "in 1,9 secondi" },
        ],
        risposta:
          "Salve Luca, sono l'assistente virtuale di Volt Service. Per 90 m² di solito si va dai 6.300 agli 8.100 €, certificazione compresa. Il prezzo preciso glielo diamo dopo un sopralluogo gratuito: va bene martedì alle 9 o giovedì alle 14:30?",
        scheda: { bisogno: "Impianto nuovo, 90 m²", fase: "Sopralluogo da fissare", ricontatto: "Domani, 9:00" },
        proposta: "Se Luca sceglie martedì, segno il sopralluogo in agenda?",
        esito: "Sopralluogo in agenda martedì alle 9:00",
      },
    ],
  },
  {
    id: "dentista",
    settore: "Studio dentistico",
    nome: "Studio Dentistico Ferri",
    luogo: "Spoleto",
    scenari: [
      {
        id: "dolore",
        etichetta: "Avete posto oggi? Ho mal di denti",
        cliente: "Marta Pieri",
        ora: "07:35",
        messaggio: "Buongiorno, ho un dolore forte a un dente da ieri sera. Avete un posto oggi?",
        passi: [
          { tipo: "arrivo", testo: "Messaggio ricevuto", dettaglio: "07:35, studio ancora chiuso" },
          { tipo: "contatti", testo: "Cerca nei contatti", dettaglio: "Marta Pieri: paziente dal 2022" },
          { tipo: "agenda", testo: "Guarda l'agenda", dettaglio: "Oggi libero alle 12:15" },
          { tipo: "regola", testo: "Rispetta le tue regole", dettaglio: "Urgenze al primo posto libero, mai diagnosi in chat" },
          { tipo: "scrive", testo: "Scrive la risposta", dettaglio: "in 1,5 secondi" },
        ],
        risposta:
          "Buongiorno Marta, sono l'assistente virtuale dello Studio Dentistico Ferri. Mi dispiace per il dolore. Oggi alle 12:15 c'è un posto per le urgenze: glielo tengo? Se nel frattempo il viso si gonfia o ha la febbre, chiami subito lo studio.",
        scheda: { bisogno: "Urgenza, dolore a un dente", fase: "Visita oggi", ricontatto: "Oggi, 12:15" },
        proposta: "Confermo a Marta la visita di oggi alle 12:15?",
        esito: "Visita in agenda oggi alle 12:15",
      },
      {
        id: "igiene",
        etichetta: "Quanto costa la pulizia dei denti?",
        cliente: "Franco Bianchi",
        ora: "19:20",
        messaggio: "Salve, vorrei prenotare una pulizia dei denti. Quanto costa e quando avete posto?",
        passi: [
          { tipo: "arrivo", testo: "Messaggio ricevuto", dettaglio: "19:20, studio chiuso" },
          { tipo: "profilo", testo: "Legge il tuo listino", dettaglio: "Igiene professionale: 80 €, 45 minuti" },
          { tipo: "agenda", testo: "Guarda l'agenda", dettaglio: "Liberi: mercoledì 17:00, venerdì 9:30" },
          { tipo: "scrive", testo: "Scrive la risposta", dettaglio: "in 1,4 secondi" },
        ],
        risposta:
          "Salve Franco, sono l'assistente virtuale dello Studio Dentistico Ferri. La seduta di igiene costa 80 € e dura circa 45 minuti. I primi posti liberi sono mercoledì alle 17:00 e venerdì alle 9:30: quale preferisce?",
        scheda: { bisogno: "Igiene professionale", fase: "Appuntamento da fissare", ricontatto: "Domani, 10:00" },
        proposta: "Il giorno prima della seduta ricordo a Franco l'appuntamento?",
        esito: "Promemoria programmato il giorno prima",
      },
    ],
  },
  {
    id: "parrucchiere",
    settore: "Parrucchiere",
    nome: "Salone Carla",
    luogo: "Foligno",
    scenari: [
      {
        id: "colore",
        etichetta: "Sabato riesci a farmi colore e piega?",
        cliente: "Giulia Rossi",
        ora: "14:12",
        messaggio: "Ciao Carla! Sabato mattina riesci a farmi colore e piega?",
        passi: [
          { tipo: "arrivo", testo: "Messaggio ricevuto", dettaglio: "14:12, hai le mani nel colore" },
          { tipo: "contatti", testo: "Cerca nei contatti", dettaglio: "Giulia Rossi: cliente fissa, castano ramato" },
          { tipo: "profilo", testo: "Legge il tuo listino", dettaglio: "Colore e piega: 65 €, 2 ore" },
          { tipo: "agenda", testo: "Guarda l'agenda", dettaglio: "Sabato libero dalle 9:00 alle 11:00" },
          { tipo: "scrive", testo: "Scrive la risposta", dettaglio: "in 1,3 secondi" },
        ],
        risposta:
          "Ciao Giulia, sono l'assistente virtuale del Salone Carla. Sabato alle 9:00 c'è posto per colore e piega, circa due ore, 65 €. Ti fisso l'appuntamento? Teniamo il solito castano ramato.",
        scheda: { bisogno: "Colore e piega, sabato", fase: "Appuntamento", ricontatto: "Venerdì mattina" },
        proposta: "Venerdì mattina ricordo a Giulia l'appuntamento di sabato?",
        esito: "Promemoria programmato per venerdì mattina",
      },
      {
        id: "spostare",
        etichetta: "Domani non riesco, possiamo spostare?",
        cliente: "Elisa Conti",
        ora: "20:05",
        messaggio: "Scusa, domani alle 16 non riesco a venire. Possiamo spostare il taglio?",
        passi: [
          { tipo: "arrivo", testo: "Messaggio ricevuto", dettaglio: "20:05, salone chiuso" },
          { tipo: "contatti", testo: "Cerca nei contatti", dettaglio: "Elisa Conti: taglio domani alle 16:00" },
          { tipo: "agenda", testo: "Guarda l'agenda", dettaglio: "Liberi: giovedì 11:00 o 18:30" },
          { tipo: "scrive", testo: "Scrive la risposta", dettaglio: "in 1,2 secondi" },
        ],
        risposta:
          "Nessun problema Elisa, sono l'assistente virtuale del Salone Carla. Posso spostarti a giovedì alle 11:00 o alle 18:30: quale ti va meglio? Intanto libero il posto di domani.",
        scheda: { bisogno: "Taglio da spostare", fase: "Appuntamento", ricontatto: "Domani, 9:00" },
        proposta: "Quando Elisa sceglie, sposto il taglio e libero il posto di domani alle 16?",
        esito: "Appuntamento spostato appena Elisa sceglie",
      },
    ],
  },
  {
    id: "estetica",
    settore: "Centro estetico",
    nome: "Beauty Lab Aurora",
    luogo: "Città di Castello",
    scenari: [
      {
        id: "ciglia",
        etichetta: "Quanto costa la laminazione ciglia?",
        cliente: "Chiara Lodi",
        ora: "23:10",
        messaggio: "Ciao, quanto costa la laminazione ciglia? C'è posto questa settimana?",
        passi: [
          { tipo: "arrivo", testo: "Messaggio ricevuto", dettaglio: "23:10, centro chiuso" },
          { tipo: "contatti", testo: "Cerca nei contatti", dettaglio: "Chiara Lodi: cliente nuova" },
          { tipo: "profilo", testo: "Legge il tuo listino", dettaglio: "Laminazione ciglia: 50 €, 1 ora" },
          { tipo: "agenda", testo: "Guarda l'agenda", dettaglio: "Liberi: giovedì 15:00, venerdì 10:00" },
          { tipo: "scrive", testo: "Scrive la risposta", dettaglio: "in 1,4 secondi" },
        ],
        risposta:
          "Ciao Chiara, sono l'assistente virtuale di Beauty Lab Aurora. La laminazione ciglia costa 50 € e dura circa un'ora. Questa settimana abbiamo posto giovedì alle 15:00 o venerdì alle 10:00: quale preferisci?",
        scheda: { bisogno: "Laminazione ciglia", fase: "Appuntamento da fissare", ricontatto: "Domani, 10:00" },
        proposta: "Se domani Chiara non sceglie, le riscrivo io?",
        esito: "Ricontatto programmato domani alle 10:00",
      },
      {
        id: "grazie",
        etichetta: "Una cliente ringrazia",
        cliente: "Sofia Marini",
        ora: "18:47",
        messaggio: "Mi sono trovata benissimo con il trattamento viso di oggi, grazie mille!",
        passi: [
          { tipo: "arrivo", testo: "Messaggio ricevuto", dettaglio: "18:47, stai chiudendo" },
          { tipo: "contatti", testo: "Cerca nei contatti", dettaglio: "Sofia Marini: trattamento viso oggi" },
          { tipo: "regola", testo: "Rispetta le tue regole", dettaglio: "Clienti contente: chiedere una recensione" },
          { tipo: "scrive", testo: "Scrive la risposta", dettaglio: "in 1,1 secondi" },
        ],
        risposta:
          "Grazie a te Sofia, che bello leggerlo! Sono l'assistente virtuale di Beauty Lab Aurora. Il prossimo trattamento è consigliato tra quattro settimane: se vuoi ti tengo un posto.",
        scheda: { bisogno: "Trattamento viso, soddisfatta", fase: "Cliente", ricontatto: "Tra 4 settimane" },
        proposta: "Mando a Sofia il link per lasciare una recensione su Google?",
        esito: "Link inviato a Sofia",
      },
    ],
  },
  {
    id: "serramenti",
    settore: "Serramenti",
    nome: "Infissi Bellini",
    luogo: "Perugia",
    scenari: [
      {
        id: "pvc",
        etichetta: "Quanto costa una finestra in PVC?",
        cliente: "Lucia Verdi",
        ora: "21:47",
        messaggio: "Buonasera, quanto costa una finestra in PVC? Ne servono 4, sono a Perugia.",
        passi: [
          { tipo: "arrivo", testo: "Messaggio ricevuto", dettaglio: "21:47, negozio chiuso" },
          { tipo: "contatti", testo: "Cerca nei contatti", dettaglio: "Lucia Verdi: cliente nuova" },
          { tipo: "profilo", testo: "Legge il tuo listino", dettaglio: "PVC da 380 €/m², posa inclusa" },
          { tipo: "regola", testo: "Rispetta le tue regole", dettaglio: "Niente prezzo finale senza misure" },
          { tipo: "scrive", testo: "Scrive la risposta", dettaglio: "in 1,8 secondi" },
        ],
        risposta:
          "Buonasera Lucia, sono l'assistente virtuale di Infissi Bellini. Le finestre in PVC partono da 380 € al metro quadro, posa inclusa. Per un prezzo preciso serve un sopralluogo, gratuito a Perugia: le va bene venerdì mattina?",
        scheda: { bisogno: "4 finestre PVC, Perugia", fase: "Da sentire", ricontatto: "Venerdì, 9:00" },
        proposta: "Ricontatto Lucia venerdì alle 9 per fissare il sopralluogo?",
        esito: "Programmato per venerdì alle 9:00",
      },
      {
        id: "zanzariere",
        etichetta: "Fate anche zanzariere?",
        cliente: "Marco Fedeli",
        ora: "13:05",
        messaggio: "Salve, fate anche le zanzariere? Le finestre le ho già cambiate l'anno scorso.",
        passi: [
          { tipo: "arrivo", testo: "Messaggio ricevuto", dettaglio: "13:05, sei in cantiere" },
          { tipo: "contatti", testo: "Cerca nei contatti", dettaglio: "Marco Fedeli: cliente dal 2025" },
          { tipo: "profilo", testo: "Legge il tuo listino", dettaglio: "Zanzariere a rullo da 120 €" },
          { tipo: "scrive", testo: "Scrive la risposta", dettaglio: "in 1,4 secondi" },
        ],
        risposta:
          "Salve Marco, sono l'assistente virtuale di Infissi Bellini. Sì, facciamo zanzariere a rullo su misura, da 120 € l'una montate. Se vuole le mando il catalogo con i colori, così sceglie con calma.",
        scheda: { bisogno: "Zanzariere su finestre 2025", fase: "Interessato", ricontatto: "Oggi, 18:00" },
        proposta: "Mando a Marco il catalogo delle zanzariere in PDF?",
        esito: "Catalogo inviato a Marco",
      },
    ],
  },
  {
    id: "bnb",
    settore: "B&B",
    nome: "Casa sull'Arco",
    luogo: "Assisi",
    scenari: [
      {
        id: "doppia",
        etichetta: "Avete una doppia libera?",
        cliente: "Anna Galli",
        ora: "07:12",
        messaggio: "Buongiorno, avete una doppia libera dal 24 al 26 aprile? Siamo in due più un cagnolino.",
        passi: [
          { tipo: "arrivo", testo: "Messaggio ricevuto", dettaglio: "07:12, stai preparando le colazioni" },
          { tipo: "agenda", testo: "Guarda il calendario", dettaglio: "Doppia libera dal 24 al 26" },
          { tipo: "profilo", testo: "Legge i tuoi prezzi", dettaglio: "Doppia 95 € a notte, colazione inclusa" },
          { tipo: "regola", testo: "Rispetta le tue regole", dettaglio: "Cani piccoli sì, 10 € a notte" },
          { tipo: "scrive", testo: "Scrive la risposta", dettaglio: "in 1,9 secondi" },
        ],
        risposta:
          "Buongiorno Anna, sono l'assistente virtuale di Casa sull'Arco. La doppia è libera dal 24 al 26 aprile: 95 € a notte con colazione, più 10 € a notte per il cagnolino. Vuole che gliela tenga fino a domani?",
        scheda: { bisogno: "Doppia 24-26 aprile, con cane", fase: "Preventivo inviato", ricontatto: "Domani, 12:00" },
        proposta: "Tengo la doppia bloccata per Anna fino a domani alle 12?",
        esito: "Camera bloccata fino a domani alle 12:00",
      },
      {
        id: "checkin",
        etichetta: "Ein Gast schreibt auf Deutsch",
        cliente: "Thomas Berger",
        ora: "16:40",
        messaggio: "Hallo! Wir kommen erst gegen 23 Uhr an. Ist ein später Check-in möglich?",
        passi: [
          { tipo: "arrivo", testo: "Messaggio ricevuto", dettaglio: "16:40, in tedesco" },
          { tipo: "contatti", testo: "Cerca nei contatti", dettaglio: "Thomas Berger: arriva il 3 maggio" },
          { tipo: "regola", testo: "Rispetta le tue regole", dettaglio: "Dopo le 22: cassetta per le chiavi" },
          { tipo: "lingua", testo: "Risponde nella sua lingua", dettaglio: "Tedesco" },
          { tipo: "scrive", testo: "Scrive la risposta", dettaglio: "in 1,7 secondi" },
        ],
        risposta:
          "Hallo Thomas, hier ist der virtuelle Assistent von Casa sull'Arco. Kein Problem: nach 22 Uhr finden Sie den Schlüssel in einer Schlüsselbox am Eingang. Den Code schicken wir Ihnen am Tag vor der Anreise.",
        scheda: { bisogno: "Arrivo il 3 maggio, verso le 23", fase: "Prenotato", ricontatto: "2 maggio, 18:00" },
        proposta: "Mando a Thomas il codice della cassetta il 2 maggio alle 18?",
        esito: "Invio programmato per il 2 maggio alle 18:00",
      },
    ],
  },
  {
    id: "immobiliare",
    settore: "Agenzia immobiliare",
    nome: "Conti Case",
    luogo: "Foligno",
    scenari: [
      {
        id: "visita",
        etichetta: "Si può vedere sabato?",
        cliente: "Giulia Neri",
        ora: "20:31",
        messaggio: "Ho visto il trilocale in via Garibaldi. È ancora disponibile? Si può vedere sabato?",
        passi: [
          { tipo: "arrivo", testo: "Messaggio ricevuto", dettaglio: "20:31, agenzia chiusa" },
          { tipo: "profilo", testo: "Cerca l'immobile", dettaglio: "Trilocale, via Garibaldi, 85 m², 149.000 €" },
          { tipo: "agenda", testo: "Guarda l'agenda", dettaglio: "Sabato: liberi alle 10:30 e alle 15:00" },
          { tipo: "scrive", testo: "Scrive la risposta", dettaglio: "in 1,5 secondi" },
        ],
        risposta:
          "Buonasera Giulia, sono l'assistente virtuale di Conti Case. Sì, il trilocale in via Garibaldi è ancora disponibile: 85 m², 149.000 €. Sabato possiamo farglielo vedere alle 10:30 o alle 15:00. Quale preferisce?",
        scheda: { bisogno: "Trilocale via Garibaldi", fase: "Visita da fissare", ricontatto: "Sabato" },
        proposta: "Se Giulia sceglie l'orario, segno la visita in agenda?",
        esito: "Visita in agenda appena Giulia sceglie",
      },
      {
        id: "valutazione",
        etichetta: "Quanto vale la mia casa?",
        cliente: "Roberto Sala",
        ora: "11:14",
        messaggio: "Buongiorno, devo vendere l'appartamento di mia madre in centro. Quanto potrebbe valere?",
        passi: [
          { tipo: "arrivo", testo: "Messaggio ricevuto", dettaglio: "11:14, sei a una visita" },
          { tipo: "contatti", testo: "Cerca nei contatti", dettaglio: "Roberto Sala: contatto nuovo" },
          { tipo: "regola", testo: "Rispetta le tue regole", dettaglio: "Le valutazioni le fa Daniele, di persona" },
          { tipo: "scrive", testo: "Scrive la risposta", dettaglio: "in 1,6 secondi" },
        ],
        risposta:
          "Buongiorno Roberto, sono l'assistente virtuale di Conti Case. Per dare un valore serio serve vedere l'appartamento: la valutazione la fa Daniele di persona, ed è gratuita. Le va bene se la chiama domani in mattinata?",
        scheda: { bisogno: "Vendita appartamento in centro", fase: "Da sentire", ricontatto: "Domani, 10:00" },
        proposta: "Chiedo a Daniele di chiamare Roberto domani alle 10?",
        esito: "Daniele lo chiama domani alle 10:00",
      },
    ],
  },
];
