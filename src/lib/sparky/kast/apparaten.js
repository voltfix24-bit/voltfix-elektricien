export const devices={
 hob:['Inductie','unknown','Kookplaat','Kookplaat of fornuis','Gebruik je nu gas of kook je al elektrisch?','Nog niet bekend|Ik kook op gas|Ik kook elektrisch|Nieuwe keuken'],
 ev:['Laadpaal','power','Laadpaal','Laadpunt voor een auto','Waar wil je laden?','Nog niet bekend|Eigen oprit|Garage|Gedeelde parkeerplek|Op straat'],
 pump:['Warmtepomp','power','Warmtepomp','Warmtepomp','Welke uitvoering?','Nog niet bekend|Hybride|Volledig elektrisch|Warmtepompboiler'],
 sun:['Zonnepanelen','rcbo','Zonnepanelen','Zonnepanelen','Wat wil je doen?','Nog niet bekend|Bestaand systeem behouden|Panelen bijplaatsen|Nieuw systeem'],
 battery:['Thuisbatterij','rcbo','Thuisbatterij','Thuisbatterij','Wil je noodstroom bij uitval?','Nog niet bekend|Ja|Nee'],
 air:['Airco','group','Airco','Airco','Hoeveel buitenunits?','Nog niet bekend|Eén|Twee|Drie of meer'],
 oven:['Oven','group','Oven','Oven','Welke uitvoering?','Nog niet bekend|Oven|Combi-oven|Stoomoven'],
 wash:['Wasmachine','group','Wasmachine','Wasmachine','Welke uitvoering?','Nog niet bekend|Wasmachine|Was-droogcombinatie'],
 more:['Meer opties'],
 dishwasher:['Vaatwasser','group'],dryer:['Wasdroger','group'],tap:['Kokendwaterkraan','group'],boiler:['Boiler','group'],sauna:['Sauna','power'],garage:['Schuur of garage','group'],floor:['Vloerverwarming','group'],bell:['Deurbel','bell'],other:['Ander apparaat','unknown']
}
export const phases=k=>['1 fase',...(['hob','other'].includes(k)?['2 fasen']:[]),'3 fasen','Weet ik niet']
export const multi='hob ev pump sun battery air oven boiler sauna garage floor other'.split(' ')
// Alleen hier maakt de fase nu uit voor de klant. De rest ziet de elektricien op de foto of bij de schouw.
export const vraagtFase=['hob','ev','pump']
export const opties=Object.keys(devices).filter(k=>k!=='more')
export const apparaatNaam=k=>k==='hob'?'Inductiekookplaat':devices[k][0]
