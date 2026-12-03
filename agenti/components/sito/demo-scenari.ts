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
    id: "fotovoltaico",
    settore: "Fotovoltaico",
    nome: "Sole Umbro Impianti",
    luogo: "Terni",
    scenari: [
      {
        id: "bolletta",
        etichetta: "Con 150 € di bolletta conviene?",
        cliente: "Paolo Ricci",
        ora: "22:18",
        messaggio: "Ciao, ho una bolletta di 150 euro al mese. Conviene mettere il fotovoltaico?",
        passi: [
          { tipo: "arrivo", testo: "Messaggio ricevuto", dettaglio: "22:18, ufficio chiuso" },
          { tipo: "contatti", testo: "Cerca nei contatti", dettaglio: "Paolo Ricci: contatto nuovo" },
          { tipo: "profilo", testo: "Legge i tuoi impianti", dettaglio: "Da 3 a 6 kW, pannelli garantiti 30 anni" },
          { tipo: "regola", testo: "Rispetta le tue regole", dettaglio: "Il risparmio lo stima solo il tecnico" },
          { tipo: "scrive", testo: "Scrive la risposta", dettaglio: "in 2,0 secondi" },
        ],
        risposta:
          "Ciao Paolo, sono l'assistente virtuale di Sole Umbro Impianti. Con 150 € al mese di solito si valuta un impianto tra 4 e 6 kW. Il risparmio preciso lo calcola il nostro tecnico dalla bolletta: me ne mandi una foto?",
        scheda: { bisogno: "Fotovoltaico, bolletta 150 €/mese", fase: "Qualificato", ricontatto: "Lunedì, 10:00" },
        proposta: "Passo Paolo al tecnico e fisso la chiamata lunedì alle 10?",
        esito: "Chiamata fissata lunedì alle 10:00",
      },
      {
        id: "batteria",
        etichetta: "Si può aggiungere la batteria?",
        cliente: "Elena Moretti",
        ora: "08:02",
        messaggio: "Buongiorno, ho l'impianto da 3 anni. Si può aggiungere una batteria?",
        passi: [
          { tipo: "arrivo", testo: "Messaggio ricevuto", dettaglio: "08:02, sei in viaggio" },
          { tipo: "contatti", testo: "Cerca nei contatti", dettaglio: "Elena Moretti: impianto 4,5 kW del 2023" },
          { tipo: "profilo", testo: "Legge i tuoi servizi", dettaglio: "Accumulo da 5 o 10 kWh" },
          { tipo: "scrive", testo: "Scrive la risposta", dettaglio: "in 1,6 secondi" },
        ],
        risposta:
          "Buongiorno Elena, sono l'assistente virtuale di Sole Umbro Impianti. Sì, sul suo impianto da 4,5 kW si può aggiungere un accumulo da 5 o da 10 kWh. Il tecnico può passare a vedere il quadro elettrico: preferisce mattina o pomeriggio?",
        scheda: { bisogno: "Batteria su impianto 4,5 kW", fase: "Da sentire", ricontatto: "Domani, 9:30" },
        proposta: "Richiamo Elena domani alle 9:30 se non risponde?",
        esito: "Promemoria messo per domani alle 9:30",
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
