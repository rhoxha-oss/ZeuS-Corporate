// Albanian and Italian. The app is written in English; this file translates what is on the screen.
// One line per text: English|Albanian|Italian. {0}, {1} are values such as names and amounts.
// Terms staff already know stay the same in every language: Check-in, Check-out, Parking, Showroom, Cash, Stock, Test drive.
// `npm test` fails when a text in the app has no translation here.
(function (root) {
const TEXTS = `
No connection. Check your internet and try again.|Nuk ka lidhje. Kontrolloni internetin dhe provoni përsëri.|Nessuna connessione. Controlla internet e riprova.
You were logged out. Please log in again.|Dolët nga llogaria. Hyni përsëri.|La sessione è scaduta. Accedi di nuovo.
Something went wrong. Try again.|Diçka shkoi keq. Provoni përsëri.|Qualcosa è andato storto. Riprova.
today {0}|sot {0}|oggi {0}
Park & Go|Park & Go|Park & Go
staff app|app i stafit|app dello staff
Park & Go staff app|Park & Go, app i stafit|Park & Go, app dello staff
Language|Gjuha|Lingua
Phone number|Numri i telefonit|Numero di telefono
Password|Password|Password
Log in|Hyr|Accedi
Choose your own password|Zgjidhni password-in tuaj|Scegli la tua password
Password you were given|Password-i që ju dhanë|Password che ti hanno dato
New password (8 characters or more)|Password i ri (të paktën 8 karaktere)|Nuova password (almeno 8 caratteri)
Save password|Ruaj password-in|Salva la password
Parking|Parking|Parking
Car showroom|Showroom makinash|Showroom auto
Rental offices|Zyra me qira|Uffici in affitto
Car wash|Lavazh|Autolavaggio
Solar and EV charging|Energji diellore dhe karikim EV|Solare e ricarica EV
Tobacco shop|Dyqan duhani|Tabaccheria
Home|Home|Home
Today|Sot|Oggi
Showroom|Showroom|Showroom
Offices|Zyrat|Uffici
Chargers|Karikuesit|Colonnine
Shop|Dyqani|Negozio
Cars|Makinat|Auto
Money|Paratë|Incassi
Staff|Stafi|Staff
More|Më shumë|Altro
Main|Kryesore|Principale
Back to home|Kthehu te Home|Torna alla Home
Change role|Ndrysho rolin|Cambia ruolo
Log out|Dil|Esci
Could not load|Nuk u ngarkua|Caricamento non riuscito
Try again|Provo përsëri|Riprova
space free|vend bosh|posto libero
spaces free|vende bosh|posti liberi
{0} space free|{0} vend bosh|{0} posto libero
{0} spaces free|{0} vende bosh|{0} posti liberi
{0} leaving today, {1} late|{0} ikin sot, {1} me vonesë|{0} in uscita oggi, {1} in ritardo
car for sale|makinë në shitje|auto in vendita
cars for sale|makina në shitje|auto in vendita
{0} reserved{1}|{0} të rezervuara{1}|{0} prenotate{1}
, {0} sold this month|, {0} të shitura këtë muaj|, {0} vendute questo mese
{0} late|{0} me vonesë|{0} in ritardo
No late payments|Asnjë pagesë e vonuar|Nessun pagamento in ritardo
{0} of {1} offices rented|{0} nga {1} zyra me qira|{0} uffici su {1} affittati
car waiting|makinë në pritje|auto in attesa
cars waiting|makina në pritje|auto in attesa
{0} being washed, {1} finished|{0} duke u larë, {1} gati|{0} in lavaggio, {1} finite
charger free|karikues i lirë|colonnina libera
chargers free|karikues të lirë|colonnine libere
{0} charger free|{0} karikues i lirë|{0} colonnina libera
{0} chargers free|{0} karikues të lirë|{0} colonnine libere
{0} charging, {1} broken|{0} në karikim, {1} me defekt|{0} in ricarica, {1} guaste
{0} sold today|{0} shitje sot|{0} venduti oggi
{0}, {1} low in stock|{0}, {1} me stock të ulët|{0}, {1} con stock basso
{0} received today|{0} të arkëtuara sot|{0} incassati oggi
All businesses|Të gjitha bizneset|Tutte le attività
No name|Pa emër|Senza nome
Space {0}|Vendi {0}|Posto {0}
Late, due|Me vonesë, duhej|In ritardo, previsto
Leaves|Ikën|Parte
Arrives|Vjen|Arriva
{0} of {1} spaces taken|{0} nga {1} vende të zëna|{0} posti su {1} occupati
{0} {1} free|{0} {1} bosh|{0} {1} liberi
{0} parked|{0} të parkuara|{0} parcheggiate
{0} late, in red|{0} me vonesë, me të kuqe|{0} in ritardo, in rosso
on late|e zënë, me vonesë|occupato, in ritardo
{0} taken today|{0} të arkëtuara sot|{0} incassati oggi
Leaving today ({0})|Check-out sot ({0})|Check-out oggi ({0})
Arriving today ({0})|Check-in sot ({0})|Check-in oggi ({0})
Check-in|Check-in|Check-in
New booking|Rezervim i ri|Nuova prenotazione
Find a car|Gjej një makinë|Trova un'auto
No more cars leave today.|Nuk ikin më makina sot.|Nessun'altra auto in uscita oggi.
No more bookings arrive today.|Nuk vijnë më rezervime sot.|Nessun altro arrivo oggi.
Search plate or name|Kërko targën ose emrin|Cerca targa o nome
Parked|Të parkuara|Parcheggiate
Booked|Të rezervuara|Prenotate
Left|Të ikura|Uscite
Cancelled|Anuluar|Annullato
No {0} cars{1}.|Asnjë makinë këtu{1}.|Nessuna auto qui{1}.
match your search|për këtë kërkim|per questa ricerca
Plate number|Targa|Targa
Name|Emri|Nome
Phone|Telefoni|Telefono
Close|Mbyll|Chiudi
Park this car|Parko këtë makinë|Parcheggia quest'auto
Save booking|Ruaj rezervimin|Salva la prenotazione
About {0} for {1} {2}, paid when leaving|Rreth {0} për {1} {2}, paguhet në check-out|Circa {0} per {1} {2}, si paga al check-out
{0} goes to space {1}|{0} shkon te vendi {1}|{0} va al posto {1}
{0} is booked|{0} u rezervua|{0} è prenotata
Space|Vendi|Posto
Arrived|Erdhi|Arrivata
To pay now, {0} {1}|Për të paguar tani, {0} {1}|Da pagare ora, {0} {1}
Check-out, paid cash|Check-out, paguar cash|Check-out, pagato cash
Check-out, paid card|Check-out, paguar me kartë|Check-out, pagato con carta
Send the driver to the cashier to pay.|Dërgojeni shoferin te arka për të paguar.|Manda il cliente alla cassa per pagare.
Check-in now|Check-in tani|Check-in ora
Cancel this booking|Anulo këtë rezervim|Annulla questa prenotazione
{0} paid {1} by {2}|{0} pagoi {1} me {2}|{0} ha pagato {1} con {2}
Tap again to cancel it|Shtyp përsëri për ta anuluar|Tocca di nuovo per annullare
{0} booking cancelled|Rezervimi {0} u anulua|Prenotazione {0} annullata
Cash|Cash|Cash
Card|Kartë|Carta
Bank transfer|Transfertë bankare|Bonifico
Cash {0}, card {1}, bank {2}|Cash {0}, kartë {1}, bankë {2}|Cash {0}, carta {1}, banca {2}
{0} in 7 days|{0} në 7 ditë|{0} in 7 giorni
Payments received, less refunds|Pagesat e marra, pa rimbursimet|Pagamenti ricevuti, meno i rimborsi
Each day|Çdo ditë|Ogni giorno
Taken today, by person|Arkëtuar sot, sipas personit|Incassato oggi, per persona
Each business, 7 days|Çdo biznes, 7 ditë|Ogni attività, 7 giorni
Card {0}, bank {1}|Kartë {0}, bankë {1}|Carta {0}, banca {1}
{0} cash to hand in|{0} cash për dorëzim|{0} cash da consegnare
No payments yet today.|Ende asnjë pagesë sot.|Ancora nessun pagamento oggi.
Management|Drejtimi|Direzione
Staff below you|Stafi nën ju|Staff sotto di te
Add a person|Shto një person|Aggiungi una persona
Switched off|I çaktivizuar|Disattivato
Add your first person. They log in with their phone number.|Shtoni personin e parë. Hyn me numrin e telefonit.|Aggiungi la prima persona. Accede con il numero di telefono.
Maintenance|Mirëmbajtje|Manutenzione
Phone, with country code|Telefoni, me prefiksin e shtetit|Telefono, con prefisso internazionale
Role|Roli|Ruolo
Add person|Shto personin|Aggiungi persona
First password (they change it when they log in)|Password-i i parë (e ndryshon kur hyn)|Prima password (la cambia al primo accesso)
{0} can now log in|{0} tani mund të hyjë|{0} ora può accedere
Give a new password|Jep një password të ri|Dai una nuova password
Save new password|Ruaj password-in e ri|Salva la nuova password
Switch off access|Çaktivizo hyrjen|Disattiva l'accesso
Switch access back on|Aktivizo përsëri hyrjen|Riattiva l'accesso
New password saved for {0}|Password-i i ri u ruajt për {0}|Nuova password salvata per {0}
{0} can no longer log in|{0} nuk mund të hyjë më|{0} non può più accedere
{0} can log in again|{0} mund të hyjë përsëri|{0} può accedere di nuovo
Remove this price|Hiq këtë çmim|Togli questo prezzo
From day|Nga dita|Dal giorno
{0} per day|{0} në ditë|{0} al giorno
Businesses|Bizneset|Attività
{0} staff|{0} në staf|{0} nello staff
Working now|Aktiv|Attivo
Screens come next|Vjen së shpejti|In arrivo
Parking spaces and prices|Vendet dhe çmimet e parkingut|Posti e prezzi del parking
Number of spaces|Numri i vendeve|Numero di posti
Add a price|Shto një çmim|Aggiungi un prezzo
Save spaces and prices|Ruaj vendet dhe çmimet|Salva posti e prezzi
Your password|Password-i juaj|La tua password
Current password|Password-i aktual|Password attuale
Change password|Ndrysho password-in|Cambia password
Spaces and prices saved|Vendet dhe çmimet u ruajtën|Posti e prezzi salvati
Password changed|Password-i u ndryshua|Password cambiata
Normal|Normal|Normale
Fast|I shpejtë|Veloce
{0} kWh|{0} kWh|{0} kWh
{0} per kWh|{0} për kWh|{0} per kWh
{0} min|{0} min|{0} min
{0} h {1} min|{0} orë {1} min|{0} h {1} min
{0} charging, in blue|{0} në karikim, me blu|{0} in ricarica, in blu
{0} broken, in red|{0} me defekt, me të kuqe|{0} guaste, in rosso
Broken|Me defekt|Guasta
Charging now ({0})|Në karikim tani ({0})|In ricarica ora ({0})
Solar and sales, 7 days|Dielli dhe shitjet, 7 ditë|Solare e vendite, 7 giorni
Solar, kWh|Diellore, kWh|Solare, kWh
Sold to cars, kWh|Shitur makinave, kWh|Venduta alle auto, kWh
In 7 days: {0} kWh from solar, {1} kWh bought, {2} sold.{3}|Në 7 ditë: {0} kWh nga dielli, {1} kWh të blera, {2} të shitura.{3}|In 7 giorni: {0} kWh dal solare, {1} kWh comprati, {2} venduti.{3}
Broken ({0})|Me defekt ({0})|Guaste ({0})
Charger {0}|Karikuesi {0}|Colonnina {0}
For {0}|Prej {0}|Da {0}
{0}, {1} kW|{0}, {1} kW|{0}, {1} kW
No cars are charging.|Asnjë makinë në karikim.|Nessuna auto in ricarica.
Finished, not paid ({0})|Gati, pa paguar ({0})|Finite, non pagate ({0})
Charger {0}, {1}|Karikuesi {0}, {1}|Colonnina {0}, {1}
Owes {0}|Detyron {0}|Deve {0}
{0} sold|{0} të shitura|{0} venduti
Solar not entered|Dielli nuk është shënuar|Solare non inserito
{0} solar|{0} nga dielli|{0} dal solare
Tap a day to enter its numbers.|Shtyp një ditë për të shënuar numrat.|Tocca un giorno per inserire i dati.
Prices and chargers|Çmimet dhe karikuesit|Prezzi e colonnine
Normal charger, {0} per kWh|Karikues normal, {0} për kWh|Colonnina normale, {0} per kWh
Fast charger, {0} per kWh|Karikues i shpejtë, {0} për kWh|Colonnina veloce, {0} per kWh
Save prices|Ruaj çmimet|Salva i prezzi
Add a charger|Shto një karikues|Aggiungi una colonnina
Prices saved. They apply to the next cars.|Çmimet u ruajtën. Vlejnë për makinat e tjera.|Prezzi salvati. Valgono dalle prossime auto.
Broken: {0}|Me defekt: {0}|Guasta: {0}
Car|Makina|Auto
Started|Filloi|Inizio
Price|Çmimi|Prezzo
Energy shown on the charger, in kWh|Energjia që tregon karikuesi, në kWh|Energia indicata dalla colonnina, in kWh
Payment|Pagesa|Pagamento
Paid now, card|Paguar tani, me kartë|Pagato ora, con carta
Paid now, cash|Paguar tani, cash|Pagato ora, cash
Pays later|Paguan më vonë|Paga dopo
Finish charging|Mbaro karikimin|Termina la ricarica
Start charging|Fillo karikimin|Avvia la ricarica
What did you do? (optional)|Çfarë bëtë? (opsionale)|Cosa hai fatto? (facoltativo)
Charger works again|Karikuesi punon përsëri|La colonnina funziona di nuovo
Report a problem|Raporto një problem|Segnala un problema
What is wrong|Cili është problemi|Qual è il problema
Mark as broken|Shëno me defekt|Segna come guasta
Last cars|Makinat e fundit|Ultime auto
, not paid|, pa paguar|, non pagato
Cancel this charge|Anulo këtë karikim|Annulla questa ricarica
Repairs|Riparimet|Riparazioni
Fixed {0} by {1}{2}|Riparuar {0} nga {1}{2}|Riparata {0} da {1}{2}
Cancel this charge, started by mistake|Anulo këtë karikim, nisi gabimisht|Annulla questa ricarica, avviata per errore
Change this charger|Ndrysho këtë karikues|Modifica questa colonnina
Charger {0} has started|Karikuesi {0} filloi|La colonnina {0} è partita
Charger {0} works again|Karikuesi {0} punon përsëri|La colonnina {0} funziona di nuovo
Charger {0} is marked as broken|Karikuesi {0} u shënua me defekt|La colonnina {0} è segnata come guasta
Cancel and refund?|Ta anuloj dhe të kthej paratë?|Annullare e rimborsare?
Charge cancelled|Karikimi u anulua|Ricarica annullata
{0} at charger {1}|{0} te karikuesi {1}|{0} alla colonnina {1}
Paid cash|Paguar cash|Pagato cash
Paid card|Paguar me kartë|Pagato con carta
{0} paid {1}|{0} pagoi {1}|{0} ha pagato {1}
Energy, {0}|Energjia, {0}|Energia, {0}
Made by the solar panels, kWh|Prodhuar nga panelet diellore, kWh|Prodotta dai pannelli solari, kWh
Bought from the grid, kWh|Blerë nga rrjeti, kWh|Comprata dalla rete, kWh
Save|Ruaj|Salva
Energy saved|Energjia u ruajt|Energia salvata
Type|Lloji|Tipo
Power, kW|Fuqia, kW|Potenza, kW
Change charger {0}|Ndrysho karikuesin {0}|Modifica la colonnina {0}
Use|Përdorimi|Uso
In use|Në përdorim|In uso
Removed for good|Hequr përfundimisht|Rimossa per sempre
Save charger|Ruaj karikuesin|Salva la colonnina
Add charger|Shto karikuesin|Aggiungi colonnina
Charger {0} saved|Karikuesi {0} u ruajt|Colonnina {0} salvata
Charger {0} added|Karikuesi {0} u shtua|Colonnina {0} aggiunta
Rent|Qiraja|Affitto
Car washes|Larjet|Lavaggi
Paid|Paguar|Pagato
Due|Afati|Scadenza
{0} of {1} rented|{0} nga {1} me qira|{0} su {1} affittati
{0} still to be paid|{0} ende për t'u paguar|{0} ancora da pagare
{0} is late|{0} me vonesë|{0} in ritardo
Free|Bosh|Libero
Invoices|Faturat|Fatture
Companies|Kompanitë|Aziende
To be paid|Për t'u paguar|Da pagare
Office|Zyra|Ufficio
No contract now|Pa kontratë tani|Nessun contratto ora
Nothing owed|Asnjë detyrim|Nessun debito
{0} {1} not invoiced|{0} {1} pa faturuar|{0} {1} da fatturare
Tap a free office above to add the first company.|Shtypni një zyrë bosh më sipër për të shtuar kompaninë e parë.|Tocca un ufficio libero qui sopra per aggiungere la prima azienda.
Invoice settings|Cilësimet e faturave|Impostazioni fatture
Your company's name, address and tax number, shown on invoices|Emri, adresa dhe NIPT-i i kompanisë suaj, dalin në fatura|Nome, indirizzo e partita IVA della tua azienda, mostrati sulle fatture
VAT on rent, %|TVSH për qiranë, %|IVA sull'affitto, %
VAT on company washes, %|TVSH për larjet e kompanive, %|IVA sui lavaggi aziendali, %
Number of offices|Numri i zyrave|Numero di uffici
Save settings|Ruaj cilësimet|Salva le impostazioni
Everything is paid.|Gjithçka është paguar.|È tutto pagato.
No paid invoices yet.|Ende asnjë faturë e paguar.|Ancora nessuna fattura pagata.
No cancelled invoices.|Asnjë faturë e anuluar.|Nessuna fattura annullata.
Settings saved. They apply to new invoices.|Cilësimet u ruajtën. Vlejnë për faturat e reja.|Impostazioni salvate. Valgono per le nuove fatture.
Office {0}|Zyra {0}|Ufficio {0}
Rent each month|Qiraja mujore|Affitto mensile
Paid on|Paguhet më|Si paga il
Day {0}|Data {0}|Giorno {0}
First month charged|Muaji i parë i faturuar|Primo mese addebitato
Contract ends|Kontrata mbaron|Fine contratto
No end date|Pa datë mbarimi|Senza scadenza
Next|Tjetri|Prossimo
Contract ends (empty means no end)|Kontrata mbaron (bosh do të thotë pa afat)|Fine contratto (vuoto significa senza scadenza)
Save contract|Ruaj kontratën|Salva il contratto
New rent, from the next invoice|Qiraja e re, nga fatura tjetër|Nuovo affitto, dalla prossima fattura
Add the next company|Shto kompaninë tjetër|Aggiungi la prossima azienda
Office {0} saved|Zyra {0} u ruajt|Ufficio {0} salvato
Rent out office {0}|Jep me qira zyrën {0}|Affitta l'ufficio {0}
Company name|Emri i kompanisë|Nome dell'azienda
Contact person|Personi i kontaktit|Persona di contatto
First month to charge|Muaji i parë për t'u faturuar|Primo mese da addebitare
Contract ends (optional)|Kontrata mbaron (opsionale)|Fine contratto (facoltativo)
Rent invoices are made on the 1st and are due on day {0}.|Faturat e qirasë bëhen më 1 dhe paguhen deri më datë {0}.|Le fatture d'affitto si creano il giorno 1 e scadono il giorno {0}.
Company|Kompania|Azienda
New company|Kompani e re|Nuova azienda
Office {0} is rented|Zyra {0} u dha me qira|L'ufficio {0} è affittato
Owes|Detyron|Deve
Washes not invoiced|Larje pa faturuar|Lavaggi da fatturare
Contact|Kontakti|Contatto
Invoice these washes now|Faturo këto larje tani|Fattura ora questi lavaggi
Otherwise this happens by itself when the month is over.|Përndryshe bëhet vetë kur mbaron muaji.|Altrimenti avviene da solo a fine mese.
Company details|Të dhënat e kompanisë|Dati dell'azienda
Save details|Ruaj të dhënat|Salva i dati
Wash invoice made for {0}|Fatura e larjeve u bë për {0}|Fattura lavaggi creata per {0}
Details saved|Të dhënat u ruajtën|Dati salvati
Invoice {0}|Fatura {0}|Fattura {0}
To|Për|A
Date|Data|Data
Total|Totali|Totale
Car washes ({0})|Larje ({0})|Lavaggi ({0})
Before VAT|Pa TVSH|IVA esclusa
VAT {0}%|TVSH {0}%|IVA {0}%
Still to pay|Mbetet për t'u paguar|Ancora da pagare
Paid by|Paguar me|Pagato con
Save payment|Ruaj pagesën|Salva il pagamento
Amount received|Shuma e marrë|Importo ricevuto
Print or save as PDF|Printo ose ruaj si PDF|Stampa o salva in PDF
Cancel this invoice|Anulo këtë faturë|Annulla questa fattura
{0} received from {1}|{0} të marra nga {1}|{0} ricevuti da {1}
Tap again. The washes go back to "not invoiced"|Shtyp përsëri. Larjet kthehen te "pa faturuar"|Tocca di nuovo. I lavaggi tornano "da fatturare"
Tap again. This month will not be charged|Shtyp përsëri. Ky muaj nuk do të faturohet|Tocca di nuovo. Questo mese non sarà addebitato
Invoice {0} cancelled|Fatura {0} u anulua|Fattura {0} annullata
Contract signed|Kontrata e nënshkruar|Contratto firmato
Customer ID checked|ID e klientit u kontrollua|Documento del cliente controllato
Invoice given|Fatura u dha|Fattura consegnata
Ownership transferred|Pronësia u kalua|Passaggio di proprietà fatto
Insurance ready|Sigurimi gati|Assicurazione pronta
Diesel|Naftë|Diesel
Petrol|Benzinë|Benzina
Hybrid|Hibride|Ibrida
Electric|Elektrike|Elettrica
LPG|Gaz (LPG)|GPL
Hatchback|Hatchback|Hatchback
Sedan|Sedan|Berlina
SUV|SUV|SUV
Van|Furgon|Furgone
Black|E zezë|Nero
White|E bardhë|Bianco
Silver|Argjend|Argento
Grey|Gri|Grigio
Blue|Blu|Blu
Red|E kuqe|Rosso
Green|Jeshile|Verde
Brown|Kafe|Marrone
Sold|Shitur|Venduto
Sale cancelled|Shitja u anulua|Vendita annullata
Delivery|Furnizim|Consegna
Counted|Numëruar|Contato
too much|tepër|in più
{0} missing|{0} mungojnë|{0} mancanti
{0} too much|{0} tepër|{0} in più
Correct|Saktë|Corretto
{0} low in stock, in red|{0} me stock të ulët, me të kuqe|{0} con stock basso, in rosso
Stock of each product, {0} low|Stock-u i çdo produkti, {0} të ulët|Stock di ogni prodotto, {0} bassi
{0} profit this month|{0} fitim këtë muaj|{0} di utile questo mese
Sales today|Shitjet sot|Vendite di oggi
Cash counts|Numërimet e arkës|Conteggi di cassa
Search or scan a barcode|Kërko ose skano barkodin|Cerca o scansiona un codice a barre
All|Të gjitha|Tutti
Add your first product to start selling.|Shtoni produktin e parë për të filluar shitjen.|Aggiungi il primo prodotto per iniziare a vendere.
Your manager has not added any products yet.|Menaxheri nuk ka shtuar ende produkte.|Il manager non ha ancora aggiunto prodotti.
Add a delivery|Shto një furnizim|Aggiungi una consegna
Add a product|Shto një produkt|Aggiungi un prodotto
Order soon ({0})|Porosit shpejt ({0})|Da ordinare presto ({0})
{0} left|{0} të mbetura|{0} rimasti
No sales yet today.|Ende asnjë shitje sot.|Ancora nessuna vendita oggi.
End my shift and count the cash|Mbyll turnin dhe numëro paratë|Chiudi il turno e conta il cash
No cash counts yet.|Ende asnjë numërim.|Ancora nessun conteggio.
{0} in stock|{0} në stock|{0} in stock
Sold out|Mbaroi|Esaurito
Change|Ndrysho|Modifica
No products match.|Asnjë produkt nuk përputhet.|Nessun prodotto trovato.
{0} {1}, {2}: pay|{0} {1}, {2}: paguaj|{0} {1}, {2}: paga
Only {0} in stock|Vetëm {0} në stock|Solo {0} in stock
No product with this barcode|Asnjë produkt me këtë barkod|Nessun prodotto con questo codice a barre
Basket|Shporta|Carrello
Empty the basket|Zbraz shportën|Svuota il carrello
One less|Një më pak|Uno in meno
One more|Një më shumë|Uno in più
{0} each|{0} secili|{0} l'uno
Adults only. Check the customer’s ID if you are not sure of their age.|Vetëm për të rritur. Kontrolloni ID-në e klientit nëse nuk jeni të sigurt për moshën.|Solo per adulti. Controlla il documento se non sei sicuro dell'età del cliente.
Basket is empty|Shporta është bosh|Il carrello è vuoto
{0} paid by {1}|{0} paguar me {1}|{0} pagati con {1}
Sale, {0}|Shitje, {0}|Vendita, {0}
Cancel and give the money back|Anulo dhe kthe paratë|Annulla e restituisci i soldi
Sale cancelled. The products are back in stock.|Shitja u anulua. Produktet u kthyen në stock.|Vendita annullata. I prodotti sono tornati in stock.
Cigarettes, lighters, drinks|Cigare, çakmakë, pije|Sigarette, accendini, bevande
Group|Grupi|Gruppo
Barcode (optional)|Barkodi (opsionale)|Codice a barre (facoltativo)
Adults only|Vetëm për të rritur|Solo per adulti
Selling price|Çmimi i shitjes|Prezzo di vendita
Buying price, each|Çmimi i blerjes, për copë|Prezzo d'acquisto, cadauno
How many you have now|Sa keni tani|Quanti ne hai ora
Warn me when only this many are left|Më njofto kur mbeten vetëm kaq|Avvisami quando ne restano solo
Save product|Ruaj produktin|Salva il prodotto
Add product|Shto produktin|Aggiungi prodotto
Stock: {0}|Stock: {0}|Stock: {0}
Why it changed (optional)|Pse ndryshoi (opsionale)|Perché è cambiato (facoltativo)
Correct the stock|Korrigjo stock-un|Correggi lo stock
Stop selling this product|Mos e shit më këtë produkt|Non vendere più questo prodotto
Buying price {0}, profit {1} each|Çmimi i blerjes {0}, fitimi {1} për copë|Prezzo d'acquisto {0}, utile {1} cadauno
I counted|Numërova|Ho contato
{0} saved|{0} u ruajt|{0} salvato
{0}: {1} in stock|{0}: {1} në stock|{0}: {1} in stock
Tap again to remove it from the shop|Shtyp përsëri për ta hequr nga dyqani|Tocca di nuovo per toglierlo dal negozio
{0} is no longer sold|{0} nuk shitet më|{0} non è più in vendita
Remove this line|Hiq këtë rresht|Togli questa riga
Product|Produkti|Prodotto
How many|Sa copë|Quanti
Price each|Çmimi për copë|Prezzo cadauno
Supplier|Furnitori|Fornitore
Add another product|Shto një produkt tjetër|Aggiungi un altro prodotto
Save delivery|Ruaj furnizimin|Salva la consegna
Delivery from {0} saved|Furnizimi nga {0} u ruajt|Consegna di {0} salvata
Count your cash|Numëroni paratë cash|Conta il tuo cash
Count the cash from your sales. Leave out the change money that stays in the till.|Numëroni paratë nga shitjet tuaja. Mos numëroni kusurin që mbetet në arkë.|Conta il cash delle tue vendite. Non contare il fondo cassa per il resto.
Cash I counted|Cash që numërova|Cash che ho contato
Note (optional)|Shënim (opsional)|Nota (facoltativa)
End my shift|Mbyll turnin|Chiudi il turno
Shift ended|Turni u mbyll|Turno chiuso
You counted|Ju numëruat|Hai contato
The app expected|App-i priste|L'app prevedeva
Difference|Diferenca|Differenza
Buying price|Çmimi i blerjes|Prezzo d'acquisto
Transport|Transporti|Trasporto
Customs|Dogana|Dogana
Repair|Riparim|Riparazione
Other|Tjetër|Altro
{0}, {1} km, {2}|{0}, {1} km, {2}|{0}, {1} km, {2}
Customer name|Emri i klientit|Nome del cliente
{0} of {1} papers|{0} nga {1} dokumente|{0} documenti su {1}
Fully paid|Paguar plotësisht|Tutto pagato
{0} profit|{0} fitim|{0} di utile
On the way|Rrugës|In arrivo
{0} {1} here|{0} {1} këtu|{0} {1} qui
{0} {1} for sale|{0} {1} në shitje|{0} {1} in vendita
{0} reserved|{0} të rezervuara|{0} prenotate
{0} sold this month|{0} të shitura këtë muaj|{0} vendute questo mese
{0} spent on stock|{0} të investuara në stock|{0} spesi per lo stock
Search make, plate or customer|Kërko markën, targën ose klientin|Cerca marca, targa o cliente
Add a car|Shto një makinë|Aggiungi un'auto
Test drives ({0})|Test drive ({0})|Test drive ({0})
For sale|Në shitje|In vendita
Reserved|Të rezervuara|Prenotate
No cars match your search.|Asnjë makinë për këtë kërkim.|Nessuna auto per questa ricerca.
No cars for sale.|Asnjë makinë në shitje.|Nessuna auto in vendita.
No reserved cars.|Asnjë makinë e rezervuar.|Nessuna auto prenotata.
No cars sold yet.|Ende asnjë makinë e shitur.|Ancora nessuna auto venduta.
No cars on the way.|Asnjë makinë rrugës.|Nessuna auto in arrivo.
Plate|Targa|Targa
VIN|VIN|VIN
Colour|Ngjyra|Colore
Customer|Klienti|Cliente
Sold by|Shitur nga|Venduto da
Still owes|Detyron ende|Deve ancora
Lowest price|Çmimi minimal|Prezzo minimo
Papers|Dokumentet|Documenti
Costs|Kostot|Costi
Total spent|Totali i shpenzuar|Totale speso
Remove this cost|Hiq këtë kosto|Togli questo costo
Profit|Fitimi|Utile
Profit when handed over|Fitimi kur të dorëzohet|Utile alla consegna
Profit at this price|Fitimi me këtë çmim|Utile a questo prezzo
Sell this car|Shit këtë makinë|Vendi quest'auto
Book a test drive|Rezervo një test drive|Prenota un test drive
Take a payment|Merr një pagesë|Registra un pagamento
Hand over the car|Dorëzo makinën|Consegna l'auto
Hand over opens when the car is fully paid and all papers are ticked.|Dorëzimi hapet kur makina është paguar plotësisht dhe të gjitha dokumentet janë shënuar.|La consegna si attiva quando l'auto è tutta pagata e tutti i documenti sono spuntati.
Add a cost|Shto një kosto|Aggiungi un costo
Change price or details|Ndrysho çmimin ose të dhënat|Modifica prezzo o dati
Cancel this sale|Anulo këtë shitje|Annulla questa vendita
{0} is handed over|{0} u dorëzua|{0} è stata consegnata
Remove?|Ta heq?|Togliere?
Cost removed|Kostoja u hoq|Costo tolto
Sell {0}|Shit {0}|Vendi {0}
Deposit paid by|Kapari paguar me|Acconto pagato con
Agreed price|Çmimi i rënë dakord|Prezzo concordato
Deposit now|Kapari tani|Acconto ora
Reserve for customer|Rezervo për klientin|Prenota per il cliente
{0} is reserved for {1}|{0} u rezervua për {1}|{0} è prenotata per {1}
Test drive, {0}|Test drive, {0}|Test drive, {0}
Day and time|Dita dhe ora|Giorno e ora
Book test drive|Rezervo test drive|Prenota test drive
Test drive booked for {0}|Test drive u rezervua për {0}|Test drive prenotato per {0}
Test drive|Test drive|Test drive
Time|Ora|Ora
They drove the car|E provoi makinën|Ha provato l'auto
They did not come|Nuk erdhi|Non è venuto
Test drive closed|Test drive u mbyll|Test drive chiuso
Payment from {0}|Pagesë nga {0}|Pagamento da {0}
Still owes {0}|Detyron ende {0}|Deve ancora {0}
Amount|Shuma|Importo
{0} received|{0} të marra|{0} ricevuti
Add a cost, {0}|Shto një kosto, {0}|Aggiungi un costo, {0}
What for|Për çfarë|Per cosa
Note|Shënim|Nota
Save cost|Ruaj koston|Salva il costo
Cost saved|Kostoja u ruajt|Costo salvato
Cancel this sale?|Ta anuloj këtë shitje?|Annullare questa vendita?
{0} goes back on sale.{1}|{0} kthehet në shitje.{1}|{0} torna in vendita.{1}
{0} has paid {1}.|{0} ka paguar {1}.|{0} ha pagato {1}.
That money|Këto para|Quei soldi
Give it back in cash|Ktheji cash|Restituisci in cash
Give it back to the card|Ktheji në kartë|Restituisci sulla carta
Give it back by bank transfer|Ktheji me transfertë bankare|Restituisci con bonifico
Keep it|Mbaji|Tienili
Cancel the sale|Anulo shitjen|Annulla la vendita
{0} is for sale again|{0} është përsëri në shitje|{0} è di nuovo in vendita
Date bought|Data e blerjes|Data d'acquisto
Where is it now|Ku është tani|Dov'è ora
In the showroom, for sale|Në showroom, në shitje|Nello showroom, in vendita
Make|Marka|Marca
Model|Modeli|Modello
Year|Viti|Anno
Kilometres|Kilometrat|Chilometri
Fuel|Karburanti|Carburante
Plate, if it has one|Targa, nëse ka|Targa, se c'è
What you paid for it|Sa e keni blerë|Quanto l'hai pagata
Asking price|Çmimi i kërkuar|Prezzo richiesto
Lowest price for salespeople|Çmimi minimal për shitësit|Prezzo minimo per i venditori
Save changes|Ruaj ndryshimet|Salva le modifiche
Add car|Shto makinën|Aggiungi auto
Changes saved|Ndryshimet u ruajtën|Modifiche salvate
{0} {1} added|{0} {1} u shtua|{0} {1} aggiunta
Private customer|Klient privat|Cliente privato
On invoice|Me faturë|In fattura
{0} {1} waiting|{0} {1} në pritje|{0} {1} in attesa
{0} being washed|{0} duke u larë|{0} in lavaggio
{0} finished|{0} gati|{0} finite
Being washed|Duke u larë|In lavaggio
No car is being washed.|Asnjë makinë duke u larë.|Nessuna auto in lavaggio.
Waiting|Në pritje|In attesa
No cars are waiting.|Asnjë makinë në pritje.|Nessuna auto in attesa.
Finished, not paid|Gati, pa paguar|Finite, non pagate
Finished today|Të mbaruara sot|Finite oggi
No finished cars yet today.|Ende asnjë makinë e mbaruar sot.|Ancora nessuna auto finita oggi.
Finished today, by person|Të mbaruara sot, sipas personit|Finite oggi, per persona
Wash types and prices|Llojet dhe çmimet e larjes|Tipi e prezzi di lavaggio
Add a wash type|Shto një lloj larjeje|Aggiungi un tipo di lavaggio
Nobody has finished a car yet today.|Askush nuk ka mbaruar ende makinë sot.|Nessuno ha ancora finito un'auto oggi.
Wash prices saved|Çmimet e larjes u ruajtën|Prezzi di lavaggio salvati
Remove this wash type|Hiq këtë lloj larjeje|Togli questo tipo di lavaggio
Normal price|Çmimi normal|Prezzo normale
Rental company|Kompani qiraje|Azienda di noleggio
Wash|Larja|Lavaggio
This wash goes on the company's invoice.|Kjo larje shkon në faturën e kompanisë.|Questo lavaggio va sulla fattura dell'azienda.
Add to queue|Shto në radhë|Aggiungi alla coda
{0} is in the queue|{0} është në radhë|{0} è in coda
Private|Privat|Privato
On the company invoice|Në faturën e kompanisë|Sulla fattura dell'azienda
Not paid|Pa paguar|Non pagato
Washer|Larës|Lavaggista
Start washing|Fillo larjen|Inizia il lavaggio
Car is finished|Makina është gati|Auto finita
Cancel this wash|Anulo këtë larje|Annulla questo lavaggio
{0} is being washed|{0} po lahet|{0} è in lavaggio
{0} is finished|{0} është gati|{0} è finita
{0} paid cash|{0} pagoi cash|{0} ha pagato cash
{0} paid by card|{0} pagoi me kartë|{0} ha pagato con carta
{0} cancelled|{0} u anulua|{0} annullato
Not found.|Nuk u gjet.|Non trovato.
Phone number or password is wrong.|Numri i telefonit ose password-i është gabim.|Numero di telefono o password errati.
Too many tries. Wait 15 minutes, or ask your manager for a new password.|Shumë prova. Prisni 15 minuta, ose kërkojini menaxherit një password të ri.|Troppi tentativi. Aspetta 15 minuti o chiedi una nuova password al tuo manager.
Please log in.|Ju lutemi hyni.|Accedi, per favore.
Choose your own password first.|Zgjidhni më parë password-in tuaj.|Prima scegli la tua password.
Your role does not allow this.|Roli juaj nuk e lejon këtë.|Il tuo ruolo non lo permette.
Your current password is wrong.|Password-i aktual është gabim.|La password attuale è errata.
Use at least 8 characters.|Përdorni të paktën 8 karaktere.|Usa almeno 8 caratteri.
Choose a different password from the current one.|Zgjidhni një password të ndryshëm nga ai aktual.|Scegli una password diversa da quella attuale.
You do not work in this business.|Ju nuk punoni në këtë biznes.|Non lavori in questa attività.
The car park is full.|Parkingu është plot.|Il parking è pieno.
No spaces left for those dates.|Nuk ka vende për këto data.|Nessun posto per quelle date.
{0} is already parked here.|{0} është e parkuar tashmë këtu.|{0} è già parcheggiata qui.
Enter the plate number.|Shkruani targën.|Inserisci la targa.
Enter the dates.|Shkruani datat.|Inserisci le date.
Leaving must be after arriving.|Dalja duhet të jetë pas ardhjes.|La partenza deve essere dopo l'arrivo.
The leaving time is in the past.|Ora e daljes ka kaluar.|L'ora di uscita è già passata.
A stay can be one year at most.|Qëndrimi mund të jetë më së shumti një vit.|La sosta può durare al massimo un anno.
This car is already marked as {0}.|Gjendja e kësaj makine tashmë është: {0}.|Lo stato di quest'auto è già: {0}.
This booking has ended. Cancel it and add the car again.|Ky rezervim ka mbaruar. Anulojeni dhe shtojeni makinën përsëri.|Questa prenotazione è scaduta. Annullala e aggiungi di nuovo l'auto.
Choose cash or card.|Zgjidhni cash ose kartë.|Scegli cash o carta.
The price has changed. Check the new amount.|Çmimi ka ndryshuar. Kontrolloni shumën e re.|Il prezzo è cambiato. Controlla il nuovo importo.
Spaces must be between 1 and 5000.|Vendet duhet të jenë nga 1 deri në 5000.|I posti devono essere tra 1 e 5000.
Check the prices. One must start from day 1, and each start day can appear once.|Kontrolloni çmimet. Një duhet të fillojë nga dita 1 dhe çdo ditë fillimi vetëm një herë.|Controlla i prezzi. Uno deve partire dal giorno 1 e ogni giorno può comparire una sola volta.
A car is parked in space {0}, so you need at least {1} spaces.|Një makinë është në vendin {0}, prandaj duhen të paktën {1} vende.|Un'auto è nel posto {0}, quindi servono almeno {1} posti.
Enter a name.|Shkruani një emër.|Inserisci un nome.
Enter the phone number with its country code, like +355 69 123 4567.|Shkruani numrin me prefiksin e shtetit, si +355 69 123 4567.|Inserisci il numero con il prefisso, come +355 69 123 4567.
The first password needs at least 8 characters.|Password-i i parë duhet të ketë të paktën 8 karaktere.|La prima password deve avere almeno 8 caratteri.
You cannot give someone this role.|Nuk mund t'i jepni dikujt këtë rol.|Non puoi assegnare questo ruolo.
That role belongs to another business.|Ky rol i përket një biznesi tjetër.|Quel ruolo appartiene a un'altra attività.
Someone already uses this phone number.|Dikush e përdor tashmë këtë numër.|Qualcuno usa già questo numero.
Check the {0}.|Kontrolloni: {0}.|Controlla: {0}.
Choose cash, card or bank.|Zgjidhni cash, kartë ose bankë.|Scegli cash, carta o banca.
Enter the make and model.|Shkruani markën dhe modelin.|Inserisci marca e modello.
Check the year.|Kontrolloni vitin.|Controlla l'anno.
Check the kilometres.|Kontrolloni kilometrat.|Controlla i chilometri.
Choose the fuel, type and colour.|Zgjidhni karburantin, llojin dhe ngjyrën.|Scegli carburante, tipo e colore.
Check the buying date.|Kontrolloni datën e blerjes.|Controlla la data d'acquisto.
The lowest price cannot be above the asking price.|Çmimi minimal nuk mund të jetë mbi çmimin e kërkuar.|Il prezzo minimo non può superare quello richiesto.
Choose if the car is on the way or for sale.|Zgjidhni nëse makina është rrugës apo në shitje.|Scegli se l'auto è in arrivo o in vendita.
A car with this VIN is already in stock.|Një makinë me këtë VIN është tashmë në stock.|Un'auto con questo VIN è già in stock.
This car is already {0}.|Gjendja e kësaj makine tashmë është: {0}.|Lo stato di quest'auto è già: {0}.
Choose what the cost is for.|Zgjidhni për çfarë është kostoja.|Scegli per cosa è il costo.
Enter the customer's name.|Shkruani emrin e klientit.|Inserisci il nome del cliente.
Choose a time from now on.|Zgjidhni një orë nga tani e tutje.|Scegli un orario futuro.
This car is not for sale now.|Kjo makinë nuk është në shitje tani.|Quest'auto ora non è in vendita.
This car already has a test drive within an hour of that time.|Kjo makinë ka një test drive tjetër brenda një ore nga ajo kohë.|Quest'auto ha già un test drive entro un'ora da quell'orario.
This test drive is already closed.|Ky test drive është mbyllur tashmë.|Questo test drive è già chiuso.
The deposit is more than the price.|Kapari është më i madh se çmimi.|L'acconto è maggiore del prezzo.
This car is not for sale yet.|Kjo makinë nuk është ende në shitje.|Quest'auto non è ancora in vendita.
This price is too low for you to agree. Ask your manager.|Ky çmim është shumë i ulët për ta pranuar ju. Pyesni menaxherin.|Non puoi accettare un prezzo così basso. Chiedi al tuo manager.
This sale is already closed.|Kjo shitje është mbyllur tashmë.|Questa vendita è già chiusa.
A payment was just added. Close this and check the new balance.|Sapo u shtua një pagesë. Mbylleni dhe kontrolloni balancën e re.|È appena stato aggiunto un pagamento. Chiudi e controlla il nuovo saldo.
That is more than the customer still owes.|Kjo është më shumë se sa detyron klienti.|È più di quanto il cliente deve ancora.
Unknown document.|Dokument i panjohur.|Documento sconosciuto.
The car is not fully paid yet.|Makina nuk është paguar ende plotësisht.|L'auto non è ancora tutta pagata.
Some documents are not ready yet.|Disa dokumente nuk janë ende gati.|Alcuni documenti non sono ancora pronti.
Check the rent.|Kontrolloni qiranë.|Controlla l'affitto.
Enter the company's name.|Shkruani emrin e kompanisë.|Inserisci il nome dell'azienda.
There is already a company with this name.|Ekziston tashmë një kompani me këtë emër.|Esiste già un'azienda con questo nome.
There are no washes to invoice.|Nuk ka larje për të faturuar.|Non ci sono lavaggi da fatturare.
Choose the first month.|Zgjidhni muajin e parë.|Scegli il primo mese.
Check the end date.|Kontrolloni datën e mbarimit.|Controlla la data di fine.
Choose the office.|Zgjidhni zyrën.|Scegli l'ufficio.
The first month can be one year ago at most.|Muaji i parë mund të jetë më së shumti një vit më parë.|Il primo mese può essere al massimo un anno fa.
Office {0} is already rented for those dates.|Zyra {0} është dhënë tashmë me qira për këto data.|L'ufficio {0} è già affittato per quelle date.
Another company has this office after that.|Një kompani tjetër e ka këtë zyrë më pas.|Un'altra azienda ha questo ufficio dopo quella data.
This invoice was cancelled.|Kjo faturë u anulua.|Questa fattura è stata annullata.
Check the amount.|Kontrolloni shumën.|Controlla l'importo.
That is more than they still owe.|Kjo është më shumë se sa detyrojnë.|È più di quanto devono ancora.
This invoice has payments, so it cannot be cancelled.|Kjo faturë ka pagesa, prandaj nuk mund të anulohet.|Questa fattura ha dei pagamenti, quindi non si può annullare.
VAT must be a whole number from 0 to 50.|TVSH duhet të jetë numër i plotë nga 0 në 50.|L'IVA deve essere un numero intero da 0 a 50.
Check the number of offices.|Kontrolloni numrin e zyrave.|Controlla il numero di uffici.
Office {0} is rented, so you need at least {1} offices.|Zyra {0} është me qira, prandaj duhen të paktën {1} zyra.|L'ufficio {0} è affittato, quindi servono almeno {1} uffici.
Choose the wash type again. The prices were just changed.|Zgjidhni përsëri llojin e larjes. Çmimet sapo ndryshuan.|Scegli di nuovo il tipo di lavaggio. I prezzi sono appena cambiati.
{0} is already in the queue.|{0} është tashmë në radhë.|{0} è già in coda.
This company has no contract now.|Kjo kompani nuk ka kontratë tani.|Questa azienda ora non ha un contratto.
This wash was cancelled.|Kjo larje u anulua.|Questo lavaggio è stato annullato.
This wash goes on the company invoice.|Kjo larje shkon në faturën e kompanisë.|Questo lavaggio va sulla fattura dell'azienda.
This wash is already paid.|Kjo larje është paguar tashmë.|Questo lavaggio è già pagato.
This wash is already on an invoice.|Kjo larje është tashmë në një faturë.|Questo lavaggio è già in una fattura.
Give every wash type a name and both prices.|Jepini çdo lloj larjeje një emër dhe të dy çmimet.|Dai a ogni tipo di lavaggio un nome e i due prezzi.
A car is already charging here.|Një makinë po karikohet tashmë këtu.|Un'auto è già in ricarica qui.
This charger is not working.|Ky karikues nuk punon.|Questa colonnina non funziona.
Enter the energy in kWh, up to 300.|Shkruani energjinë në kWh, deri në 300.|Inserisci l'energia in kWh, fino a 300.
This charge has already ended.|Ky karikim ka mbaruar tashmë.|Questa ricarica è già terminata.
There is nothing to pay.|Nuk ka asgjë për të paguar.|Non c'è niente da pagare.
This charge is already paid.|Ky karikim është paguar tashmë.|Questa ricarica è già pagata.
This charge is already cancelled.|Ky karikim është anuluar tashmë.|Questa ricarica è già annullata.
Write what is wrong.|Shkruani cili është problemi.|Scrivi qual è il problema.
A problem is already reported here.|Një problem është raportuar tashmë këtu.|Un problema è già stato segnalato qui.
This charger is already working.|Ky karikues punon tashmë.|Questa colonnina funziona già.
Choose normal or fast.|Zgjidhni normal ose i shpejtë.|Scegli normale o veloce.
Check the power in kW.|Kontrolloni fuqinë në kW.|Controlla la potenza in kW.
A car is charging here. Try again when it has finished.|Një makinë po karikohet këtu. Provoni përsëri kur të mbarojë.|Un'auto è in ricarica qui. Riprova quando ha finito.
Check the prices.|Kontrolloni çmimet.|Controlla i prezzi.
Check the solar energy.|Kontrolloni energjinë diellore.|Controlla l'energia solare.
Check the energy bought.|Kontrolloni energjinë e blerë.|Controlla l'energia comprata.
Check the date.|Kontrolloni datën.|Controlla la data.
This day has not come yet.|Kjo ditë nuk ka ardhur ende.|Questo giorno non è ancora arrivato.
Add at least one product.|Shtoni të paktën një produkt.|Aggiungi almeno un prodotto.
Check the quantities.|Kontrolloni sasitë.|Controlla le quantità.
A product is on the list twice.|Një produkt është dy herë në listë.|Un prodotto è due volte nella lista.
A product was removed. Load the page again.|Një produkt u hoq. Ringarkoni faqen.|Un prodotto è stato tolto. Ricarica la pagina.
Load the page again.|Ringarkoni faqen.|Ricarica la pagina.
A price has changed. Check the new total.|Një çmim ka ndryshuar. Kontrolloni totalin e ri.|Un prezzo è cambiato. Controlla il nuovo totale.
Only {0} of {1} in stock. If you have more, ask your manager to correct it.|Vetëm {0} {1} në stock. Nëse keni më shumë, kërkojini menaxherit ta korrigjojë.|Solo {0} {1} in stock. Se ne hai di più, chiedi al manager di correggere.
This sale is already cancelled.|Kjo shitje është anuluar tashmë.|Questa vendita è già annullata.
Check the price.|Kontrolloni çmimin.|Controlla il prezzo.
Check the low stock number.|Kontrolloni numrin e stock-ut të ulët.|Controlla il numero di stock basso.
Enter the name.|Shkruani emrin.|Inserisci il nome.
Another product has this name or barcode.|Një produkt tjetër ka këtë emër ose barkod.|Un altro prodotto ha questo nome o codice a barre.
Check the stock.|Kontrolloni stock-un.|Controlla lo stock.
Check the buying price.|Kontrolloni çmimin e blerjes.|Controlla il prezzo d'acquisto.
Some were just sold or added: the app now says {0}. Count again.|Disa sapo u shitën ose u shtuan: app-i tani tregon {0}. Numëroni përsëri.|Alcuni sono appena stati venduti o aggiunti: ora l'app dice {0}. Conta di nuovo.
Enter the supplier's name.|Shkruani emrin e furnitorit.|Inserisci il nome del fornitore.
Check the buying prices.|Kontrolloni çmimet e blerjes.|Controlla i prezzi d'acquisto.
Enter the cash you counted.|Shkruani cash që numëruat.|Inserisci il cash che hai contato.
You have no sales since your last cash count.|Nuk keni shitje që nga numërimi i fundit.|Non hai vendite dal tuo ultimo conteggio.
CEO|CEO|CEO
Head of finance|Drejtues i financës|Responsabile finanza
Head of HR|Drejtues i HR|Responsabile HR
Location manager|Menaxher i lokacionit|Manager della sede
Parking manager|Menaxher i parkingut|Manager del parking
Parking shift supervisor|Supervizor turni, parking|Supervisore di turno, parking
Car wash shift supervisor|Supervizor turni, lavazh|Supervisore di turno, autolavaggio
EV charging shift supervisor|Supervizor turni, karikim EV|Supervisore di turno, ricarica EV
Shop shift supervisor|Supervizor turni, dyqan|Supervisore di turno, negozio
Parking cashier|Arkëtar i parkingut|Cassiere del parking
Gate attendant|Punonjës i portës|Addetto all'ingresso
Shuttle driver|Shofer i shuttle-it|Autista dello shuttle
Property manager|Menaxher i zyrave|Manager degli uffici
Contracts and billing officer|Përgjegjës i kontratave dhe faturave|Addetto a contratti e fatture
Energy manager|Menaxher i energjisë|Manager dell'energia
Charger technician|Teknik i karikuesve|Tecnico delle colonnine
Customer support|Mbështetje për klientët|Assistenza clienti
Car wash manager|Menaxher i lavazhit|Manager dell'autolavaggio
Car wash cashier|Arkëtar i lavazhit|Cassiere dell'autolavaggio
Shop manager|Menaxher i dyqanit|Manager del negozio
Shop seller|Shitës i dyqanit|Addetto alle vendite
Sales manager|Menaxher i shitjeve|Manager delle vendite
Salesperson|Shitës makinash|Venditore auto
Paperwork officer|Përgjegjës i dokumenteve|Addetto ai documenti
Maintenance manager|Menaxher i mirëmbajtjes|Manager della manutenzione
Mechanic|Mekanik|Meccanico
Electrician|Elektricist|Elettricista
Cleaner|Pastrues|Addetto alle pulizie
Outside only|Vetëm jashtë|Solo esterno
Inside and outside|Brenda dhe jashtë|Interno ed esterno
Full clean|Larje e plotë|Pulizia completa
day|ditë|giorno
days|ditë|giorni
car|makinë|auto
cars|makina|auto
space|vend|posto
spaces|vende|posti
sale|shitje|vendita
sales|shitje|vendite
{0} sale|{0} shitje|{0} vendita
{0} sales|{0} shitje|{0} vendite
{0} product|{0} produkt|{0} prodotto
{0} products|{0} produkte|{0} prodotti
item|artikull|articolo
items|artikuj|articoli
wash|larje|lavaggio
washes|larje|lavaggi
cash|cash|cash
card|kartë|carta
bank|bankë|banca
paid|paguar|pagato
person|person|persona
people|persona|persone
charger|karikues|colonnina
chargers|karikues|colonnine
parked|e parkuar|parcheggiata
booked|e rezervuar|prenotata
left|e ikur|uscita
cancelled|e anuluar|annullata
waiting|në pritje|in attesa
washing|duke u larë|in lavaggio
done|e mbaruar|finita
reserved|e rezervuar|prenotata
sold|e shitur|venduta
coming|rrugës|in arrivo
for_sale|në shitje|in vendita
price|çmimi|prezzo
lowest price|çmimi minimal|prezzo minimo
buying price|çmimi i blerjes|prezzo d'acquisto
cost|kostoja|costo
deposit|kapari|acconto
amount|shuma|importo
Late, due {0}|Me vonesë, afati {0}|In ritardo, scadenza {0}
due {0}|afati {0}|scadenza {0}
Being washed ({0})|Duke u larë ({0})|In lavaggio ({0})
Waiting ({0})|Në pritje ({0})|In attesa ({0})
Finished today ({0})|Të mbaruara sot ({0})|Finite oggi ({0})
{0} car|{0} makinë|{0} auto
{0} cars|{0} makina|{0} auto
Normal (AC)|Normal (AC)|Normale (AC)
Fast (DC)|I shpejtë (DC)|Veloce (DC)
Choose who you are, to see what each person sees.|Zgjidhni kush jeni, për të parë çfarë sheh secili.|Scegli chi sei, per vedere cosa vede ognuno.
Preview with sample cars, people and prices. Changes disappear when you close or reload the page.|Pamje prove me makina, persona dhe çmime shembull. Ndryshimet zhduken kur mbyllni ose ringarkoni faqen.|Anteprima con auto, persone e prezzi di esempio. Le modifiche spariscono quando chiudi o ricarichi la pagina.
{0} person|{0} person|{0} persona
{0} people|{0} persona|{0} persone
technician|teknik|tecnico
Refunded|Rimbursuar|Rimborsato
Given back|Kthyer|Restituito
Give money back|Kthe paratë|Restituisci i soldi
Give money back,|Kthe paratë,|Restituisci i soldi,
The customer paid cash. Give cash back from the till.|Klienti pagoi cash. Kthejeni cash nga arka.|Il cliente ha pagato cash. Restituisci il cash dalla cassa.
The customer paid by card. Also make the refund on the card terminal.|Klienti pagoi me kartë. Bëjeni rimbursimin edhe në terminalin POS.|Il cliente ha pagato con carta. Fai il rimborso anche sul terminale POS.
Amount to give back|Shuma për t'u kthyer|Importo da restituire
Reason|Arsyeja|Motivo
Save refund|Ruaj rimbursimin|Salva il rimborso
{0} given back for {1}|{0} u kthyen për {1}|{0} restituiti per {1}
Write the reason.|Shkruani arsyen.|Scrivi il motivo.
A refund was just given. Close this and look again.|Sapo u bë një rimbursim. Mbylleni dhe shikoni përsëri.|È appena stato fatto un rimborso. Chiudi e guarda di nuovo.
That is more than the customer paid.|Kjo është më shumë se sa pagoi klienti.|È più di quanto ha pagato il cliente.
{0} cash given back|{0} cash të kthyera|{0} cash restituiti
Jobs|Punët|Lavori
open job|punë e hapur|lavoro aperto
open jobs|punë të hapura|lavori aperti
{0} open job|{0} punë e hapur|{0} lavoro aperto
{0} open jobs|{0} punë të hapura|{0} lavori aperti
{0} urgent, {1} being fixed|{0} urgjente, {1} në riparim|{0} urgenti, {1} in riparazione
{0} urgent, in red|{0} urgjente, me të kuqe|{0} urgenti, in rosso
{0} being fixed, in white|{0} në riparim, me të bardhë|{0} in riparazione, in bianco
{0} spent this month|{0} të shpenzuara këtë muaj|{0} spesi questo mese
To do ({0})|Për t'u bërë ({0})|Da fare ({0})
My jobs ({0})|Punët e mia ({0})|I miei lavori ({0})
Finished|Të mbaruara|Finiti
No finished jobs yet.|Ende asnjë punë e mbaruar.|Ancora nessun lavoro finito.
Nothing to do here.|Asgjë për të bërë këtu.|Niente da fare qui.
Being fixed|Në riparim|In riparazione
Fixed|Riparuar|Riparato
Nobody yet|Ende askush|Ancora nessuno
Urgent|Urgjente|Urgente
Where|Ku|Dove
Who should fix it|Kush duhet ta rregullojë|Chi deve ripararlo
Reported by|Raportuar nga|Segnalato da
Worker|Punonjësi|Addetto
What was done|Çfarë u bë|Cosa è stato fatto
Cost|Kostoja|Costo
Start this job|Fillo këtë punë|Inizia questo lavoro
Job is finished|Puna mbaroi|Lavoro finito
What did you do|Çfarë bëtë|Cosa hai fatto
Cost of parts and outside work (optional)|Kostoja e pjesëve dhe e punës nga jashtë (opsionale)|Costo di ricambi e lavori esterni (facoltativo)
Give this job to|Jepja këtë punë|Assegna questo lavoro a
Save worker|Ruaj punonjësin|Salva l'addetto
Cancel this job|Anulo këtë punë|Annulla questo lavoro
Correct the cost|Korrigjo koston|Correggi il costo
Open this job again|Hape përsëri këtë punë|Riapri questo lavoro
Tap again to open it|Shtyp përsëri për ta hapur|Tocca di nuovo per riaprirlo
Job started|Puna filloi|Lavoro iniziato
Job finished|Puna u mbarua|Lavoro terminato
Worker saved|Punonjësi u ruajt|Addetto salvato
Job cancelled|Puna u anulua|Lavoro annullato
Job is open again|Puna u hap përsëri|Il lavoro è di nuovo aperto
What is the problem|Cili është problemi|Qual è il problema
Exact place (optional)|Vendi i saktë (opsionale)|Posto esatto (facoltativo)
Charger 7, office 3|Karikuesi 7, zyra 3|Colonnina 7, ufficio 3
Not sure|Nuk e di|Non lo so
Urgent: it is dangerous or stops the work|Urgjente: është e rrezikshme ose ndalon punën|Urgente: è pericoloso o blocca il lavoro
Send report|Dërgo raportin|Invia la segnalazione
Reported. The maintenance team can see it.|U raportua. Ekipi i mirëmbajtjes e sheh.|Segnalato. La squadra di manutenzione lo vede.
Problems you reported|Problemet që raportuat|Problemi che hai segnalato
{0} days|{0} ditë|{0} giorni
{0} h|{0} orë|{0} h
Write what the problem is.|Shkruani cili është problemi.|Scrivi qual è il problema.
Choose who should fix it.|Zgjidhni kush duhet ta rregullojë.|Scegli chi deve ripararlo.
Choose where the problem is.|Zgjidhni ku është problemi.|Scegli dov'è il problema.
You have already reported this. The team can see it.|E keni raportuar tashmë. Ekipi e sheh.|L'hai già segnalato. La squadra lo vede.
This job was just changed. Close this and look again.|Kjo punë sapo ndryshoi. Mbylleni dhe shikoni përsëri.|Questo lavoro è appena cambiato. Chiudi e guarda di nuovo.
This job was given to someone else.|Kjo punë iu dha dikujt tjetër.|Questo lavoro è stato assegnato a un altro.
Write what you did.|Shkruani çfarë bëtë.|Scrivi cosa hai fatto.
Check the cost.|Kontrolloni koston.|Controlla il costo.
This person is not in the maintenance team.|Ky person nuk është në ekipin e mirëmbajtjes.|Questa persona non è nella squadra di manutenzione.
Staff transport|Transporti i stafit|Trasporto dello staff
Rides|Udhëtimet|Corse
Transport coordinator|Koordinator i transportit|Coordinatore dei trasporti
Staff driver|Shofer i stafit|Autista dello staff
ride today|udhëtim sot|corsa oggi
rides today|udhëtime sot|corse oggi
{0} ride today|{0} udhëtim sot|{0} corsa oggi
{0} rides today|{0} udhëtime sot|{0} corse oggi
{0} passengers, {1} without a driver|{0} pasagjerë, {1} pa shofer|{0} passeggeri, {1} senza autista
To work|Për në punë|Al lavoro
Back home|Për në shtëpi|A casa
Planned|Planifikuar|Pianificata
On the road|Në rrugë|In viaggio
Completed|Përfunduar|Completata
On board|Në mjet|A bordo
Not here|Nuk është këtu|Non c'è
Day before|Dita para|Giorno prima
Day after|Dita pas|Giorno dopo
ride|udhëtim|corsa
rides|udhëtime|corse
{0} ride|{0} udhëtim|{0} corsa
{0} rides|{0} udhëtime|{0} corse
{0} passengers|{0} pasagjerë|{0} passeggeri
{0} still need a ride|{0} ende pa udhëtim|{0} ancora senza corsa
Plan a ride|Planifiko një udhëtim|Pianifica una corsa
No driver yet|Ende pa shofer|Ancora senza autista
{0} of {1} seats|{0} nga {1} vende|{0} posti su {1}
No rides are planned for this day.|Asnjë udhëtim i planifikuar për këtë ditë.|Nessuna corsa pianificata per questo giorno.
You have no rides on this day.|Nuk keni udhëtime këtë ditë.|Non hai corse in questo giorno.
Staff who need transport ({0})|Stafi që ka nevojë për transport ({0})|Staff che ha bisogno di trasporto ({0})
Nobody has asked for transport yet. Each person switches it on under More.|Askush nuk ka kërkuar ende transport. Secili e aktivizon te Më shumë.|Nessuno ha ancora chiesto il trasporto. Ognuno lo attiva in Altro.
Nobody has asked for transport yet.|Askush nuk ka kërkuar ende transport.|Nessuno ha ancora chiesto il trasporto.
Choose a person|Zgjidh një person|Scegli una persona
No rides|Asnjë udhëtim|Nessuna corsa
No ride to work|Pa udhëtim për në punë|Nessuna corsa per il lavoro
No ride home|Pa udhëtim për në shtëpi|Nessuna corsa per casa
Vehicle|Mjeti|Veicolo
Driver|Shoferi|Autista
Status|Gjendja|Stato
Passengers ({0})|Pasagjerët ({0})|Passeggeri ({0})
Call|Telefono|Chiama
Map|Harta|Mappa
No passengers yet.|Ende pa pasagjerë.|Ancora nessun passeggero.
Start this ride|Fillo këtë udhëtim|Inizia questa corsa
Ride is finished|Udhëtimi mbaroi|Corsa finita
Change this ride|Ndrysho këtë udhëtim|Modifica questa corsa
Copy to another day|Kopjo në një ditë tjetër|Copia in un altro giorno
Cancel this ride|Anulo këtë udhëtim|Annulla questa corsa
Ride finished|Udhëtimi u mbyll|Corsa terminata
Ride cancelled|Udhëtimi u anulua|Corsa annullata
Day|Dita|Giorno
Direction|Drejtimi|Direzione
The driver starts at|Shoferi niset në orën|L'autista parte alle
Seats for passengers|Vende për pasagjerë|Posti per i passeggeri
Van 1|Furgoni 1|Furgone 1
Passengers and pickup times|Pasagjerët dhe oraret e marrjes|Passeggeri e orari di ritiro
Pickup time|Ora e marrjes|Orario di ritiro
Save ride|Ruaj udhëtimin|Salva la corsa
Plan ride|Planifiko udhëtimin|Pianifica la corsa
Ride saved|Udhëtimi u ruajt|Corsa salvata
Ride planned|Udhëtimi u planifikua|Corsa pianificata
The same vehicle, driver, passengers and times.|I njëjti mjet, shofer, pasagjerë dhe orare.|Stesso veicolo, autista, passeggeri e orari.
Copy ride|Kopjo udhëtimin|Copia la corsa
Ride copied|Udhëtimi u kopjua|Corsa copiata
Needs transport|Ka nevojë për transport|Ha bisogno di trasporto
Where the driver should stop|Ku duhet të ndalojë shoferi|Dove deve fermarsi l'autista
today|sot|oggi
Locations|Vendndodhjet|Sedi
Location|Vendndodhja|Sede
You are here|Jeni këtu|Sei qui
Add a location|Shto një vendndodhje|Aggiungi una sede
Add businesses here|Shto biznese këtu|Aggiungi attività qui
Name of the location|Emri i vendndodhjes|Nome della sede
Businesses at this location|Bizneset në këtë vendndodhje|Attività in questa sede
Add location|Shto vendndodhjen|Aggiungi la sede
Location added|Vendndodhja u shtua|Sede aggiunta
Location saved|Vendndodhja u ruajt|Sede salvata
Save location|Ruaj vendndodhjen|Salva la sede
A business cannot be removed once it is added.|Një biznes nuk hiqet më pasi shtohet.|Un'attività non si può togliere dopo averla aggiunta.
Each business starts with standard prices. Set the real spaces, offices, chargers and prices in each business.|Çdo biznes fillon me çmime standarde. Vendosni vendet, zyrat, karikuesit dhe çmimet reale te secili biznes.|Ogni attività parte con prezzi standard. Imposta posti, uffici, colonnine e prezzi reali in ogni attività.
Enter the name of the location.|Shkruani emrin e vendndodhjes.|Inserisci il nome della sede.
Choose at least one business.|Zgjidhni të paktën një biznes.|Scegli almeno un'attività.
A location with this name already exists.|Ekziston tashmë një vendndodhje me këtë emër.|Esiste già una sede con questo nome.
The preview has one location only.|Pamja paraprake ka vetëm një vendndodhje.|L'anteprima ha una sola sede.
My transport|Transporti im|Il mio trasporto
Pickup {0}|Marrja {0}|Ritiro {0}
I need transport to work|Kam nevojë për transport për në punë|Ho bisogno del trasporto per il lavoro
Street, village or a place everyone knows|Rruga, fshati ose një vend që e dinë të gjithë|Via, paese o un posto che tutti conoscono
Map position is saved. Tap to take it again|Pozicioni në hartë u ruajt. Shtyp për ta marrë përsëri|Posizione sulla mappa salvata. Tocca per prenderla di nuovo
Add my map position, when I am at that place|Shto pozicionin tim në hartë, kur jam në atë vend|Aggiungi la mia posizione, quando sono in quel posto
Save my transport|Ruaj transportin tim|Salva il mio trasporto
This phone cannot give its position.|Ky telefon nuk e jep dot pozicionin.|Questo telefono non può dare la posizione.
Position taken. Now tap Save my transport|Pozicioni u mor. Tani shtyp Ruaj transportin tim|Posizione presa. Ora tocca Salva il mio trasporto
The position could not be read. Allow it in the phone settings.|Pozicioni nuk u lexua. Lejojeni te cilësimet e telefonit.|Posizione non letta. Consentila nelle impostazioni del telefono.
Your transport is saved|Transporti juaj u ruajt|Il tuo trasporto è salvato
Write where the driver should stop.|Shkruani ku duhet të ndalojë shoferi.|Scrivi dove deve fermarsi l'autista.
The map position could not be read. Try again.|Pozicioni në hartë nuk u lexua. Provoni përsëri.|Posizione sulla mappa non letta. Riprova.
Check the time.|Kontrolloni orën.|Controlla l'ora.
Choose to work or back home.|Zgjidhni për në punë ose për në shtëpi.|Scegli al lavoro o a casa.
Enter the vehicle.|Shkruani mjetin.|Inserisci il veicolo.
Check the number of seats.|Kontrolloni numrin e vendeve.|Controlla il numero di posti.
Check the passengers.|Kontrolloni pasagjerët.|Controlla i passeggeri.
There are more passengers than seats.|Ka më shumë pasagjerë se vende.|Ci sono più passeggeri che posti.
Choose a driver from the transport team.|Zgjidhni një shofer nga ekipi i transportit.|Scegli un autista della squadra trasporti.
{0} is already on another ride that day.|{0} është tashmë në një udhëtim tjetër atë ditë.|{0} è già su un'altra corsa quel giorno.
This is not your ride.|Ky nuk është udhëtimi juaj.|Questa non è la tua corsa.
This ride was just changed. Close this and look again.|Ky udhëtim sapo ndryshoi. Mbylleni dhe shikoni përsëri.|Questa corsa è appena cambiata. Chiudi e guarda di nuovo.
Mark every passenger first: on board or not here.|Shënoni më parë çdo pasagjer: në mjet ose nuk është këtu.|Prima segna ogni passeggero: a bordo o non c'è.
Check the deposit.|Kontrolloni kaparin.|Controlla l'acconto.
`;
const LANGS = { en: ['English', 'en-GB'], sq: ['Shqip', 'it-IT'], it: ['Italiano', 'it-IT'] };
const rows = TEXTS.trim().split('\n').map(l => l.split('|'));
if (typeof module !== 'undefined') { module.exports = { rows }; return; }

// Many phones cannot write Albanian dates, so the names are here. Numbers and times look the same as in Italian.
const DAYS = ['die', 'hën', 'mar', 'mër', 'enj', 'pre', 'sht'];
const MONTHS = ['janar', 'shkurt', 'mars', 'prill', 'maj', 'qershor', 'korrik', 'gusht', 'shtator', 'tetor', 'nëntor', 'dhjetor'];
const SHORT = ['jan', 'shk', 'mar', 'pri', 'maj', 'qer', 'korr', 'gush', 'sht', 'tet', 'nën', 'dhj'];
const albanian = (d, o) => [o.weekday && DAYS[d.getDay()], o.day && d.getDate(), (o.month === 'long' ? MONTHS : SHORT)[d.getMonth()], o.year && d.getFullYear()].filter(Boolean).join(' ');
const read = () => { try { return localStorage.getItem('lang'); } catch { return null; } };
const device = () => (navigator.languages || []).map(l => l.slice(0, 2)).find(l => LANGS[l]);
let lang = read(), exact, patterns, cache;
if (!LANGS[lang]) lang = device() || 'en';
function load() {
  document.documentElement.lang = lang; exact = new Map(); patterns = []; cache = new Map();
  if (lang === 'en') return;
  const col = lang === 'sq' ? 1 : 2;
  for (const r of rows) {
    if (!/\{\d\}/.test(r[0])) { exact.set(r[0], r[col]); continue; }
    const order = [...r[0].matchAll(/\{(\d)\}/g)].map(m => m[1]);
    const re = new RegExp('^' + r[0].split(/\{\d\}/).map(s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('(.*?)') + '$');
    patterns.push({ re, order, to: r[col], size: r[0].replace(/\{\d\}/g, '').length });
  }
  patterns.sort((a, b) => b.size - a.size); // the most exact sentence wins
}
function find(s) {
  if (exact.has(s)) return exact.get(s);
  for (const p of patterns) {
    const m = s.match(p.re);
    if (m) return p.to.replace(/\{(\d)\}/g, (x, n) => tr(m[p.order.indexOf(n) + 1]));
  }
  for (const by of [/(?<=[.!?]) /, /, /]) { // several texts in one line
    const parts = s.split(by); if (parts.length < 2) continue;
    const done = parts.map(tr); if (done.some((x, i) => x !== parts[i])) return done.join(by.source === ', ' ? ', ' : ' ');
  }
  return null;
}
function tr(s) {
  if (lang === 'en' || !/\p{L}{2}/u.test(s)) return s;
  const core = s.trim().replace(/\s+/g, ' ');
  if (!cache.has(core)) { if (cache.size > 5000) cache.clear(); cache.set(core, find(core)); }
  const t = cache.get(core);
  if (t === null) { root.I18N_MISSES?.add(core); return s; }
  return s.match(/^\s*/)[0] + t + s.match(/\s*$/)[0];
}
const ATTRS = ['placeholder', 'aria-label', 'label'];
function text(n) {
  const o = n.parentElement;
  if (o?.tagName === 'OPTION' && !o.hasAttribute('value')) o.setAttribute('value', o.textContent); // forms always send English
  const t = tr(n.data); if (t !== n.data) n.data = t;
}
function translate(n) {
  if (n.nodeType === 3) return text(n);
  if (n.nodeType !== 1) return;
  const w = document.createTreeWalker(n, 5);
  for (let x = n; x; x = w.nextNode()) {
    if (x.nodeType === 3) text(x);
    else for (const a of ATTRS) if (x.hasAttribute(a)) x.setAttribute(a, tr(x.getAttribute(a)));
  }
}
// Runs before the phone draws, so English never flashes on the screen.
const watch = new MutationObserver(list => {
  if (lang !== 'en') for (const m of list) if (m.type === 'characterData') text(m.target); else m.addedNodes.forEach(n => { if (n.isConnected) translate(n); });
  watch.takeRecords();
});
watch.observe(document.body, { childList: true, subtree: true, characterData: true });
load();
root.I18n = {
  locale: () => LANGS[lang][1],
  date: (d, o) => lang === 'sq' ? albanian(d, o) : d.toLocaleDateString(LANGS[lang][1], o),
  picker: () => `<div class="seg" id="langs">${Object.keys(LANGS).map(k => `<button type="button" lang="${k}" data-lang="${k}" aria-pressed="${k === lang}">${LANGS[k][0]}</button>`).join('')}</div>`,
  // "again" draws the current screen once more, in the new language.
  bind: again => document.querySelectorAll('[data-lang]').forEach(b => b.onclick = () => { lang = b.dataset.lang; try { localStorage.setItem('lang', lang); } catch { /* private window */ } load(); again(); }),
};
})(this);
