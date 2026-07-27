const router = require('express').Router();
const { HttpError } = require('../middleware/error');
function localClock(unixSeconds, offsetSeconds=0) {
  const date=new Date((Number(unixSeconds)+Number(offsetSeconds))*1000);
  return date.toISOString().slice(11,16);
}
router.get('/', async (req,res,next)=>{ try {
  const { lat,lng,city } = req.query; if ((!lat || !lng) && !city) throw new HttpError(400,'Provide lat/lng or city');
  const key=process.env.OPENWEATHER_API_KEY; if(!key) throw new HttpError(503,'Weather provider is not configured');
  const place=city?`q=${encodeURIComponent(city)}`:`lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lng)}`;
  const [currentRes,forecastRes]=await Promise.all([
    fetch(`https://api.openweathermap.org/data/2.5/weather?${place}&appid=${encodeURIComponent(key)}&units=metric`,{signal:AbortSignal.timeout(15000)}),
    fetch(`https://api.openweathermap.org/data/2.5/forecast?${place}&appid=${encodeURIComponent(key)}&units=metric`,{signal:AbortSignal.timeout(15000)})
  ]);
  const current=await currentRes.json();const forecast=await forecastRes.json();
  if(!currentRes.ok) throw new HttpError(currentRes.status,current.message||'Weather request failed');
  if(!forecastRes.ok) throw new HttpError(forecastRes.status,forecast.message||'Forecast request failed');
  const timezoneOffset=Number(current.timezone||0);const daily=[];const seen=new Set();for(const x of forecast.list||[]){const localDate=new Date((Number(x.dt)+timezoneOffset)*1000).toISOString().slice(0,10);if(!seen.has(localDate)){seen.add(localDate);daily.push({day:new Date(`${localDate}T12:00:00Z`).toLocaleDateString('en-US',{weekday:'short',timeZone:'UTC'}),high_c:Math.round(x.main.temp_max),low_c:Math.round(x.main.temp_min),condition:x.weather?.[0]?.main||''});if(daily.length===5)break}}
  res.json({ok:true,data:{location:current.name,temp_c:Math.round(current.main.temp),feels_like_c:Math.round(current.main.feels_like),condition:current.weather?.[0]?.description||'',humidity:current.main.humidity,wind_kph:Math.round((current.wind?.speed||0)*3.6),pressure_hpa:current.main.pressure,sunrise:localClock(current.sys.sunrise,timezoneOffset),sunset:localClock(current.sys.sunset,timezoneOffset),hourly:(forecast.list||[]).slice(0,8).map(x=>({hour:new Date((Number(x.dt)+timezoneOffset)*1000).toISOString().slice(11,13),temp_c:Math.round(x.main.temp),condition:x.weather?.[0]?.main||''})),daily,timezone_offset:timezoneOffset,updated_at:new Date().toISOString()},meta:{source:'openweathermap'}});
}catch(e){next(e)}});
module.exports=router;
