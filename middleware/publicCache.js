// Lista parfema i popusti su isti za sve goste, pa ih CDN smije čuvati. Poslije 30 sekundi gost odmah dobije
// sačuvanu listu, a CDN u pozadini traži svježu. Tako niko ne čeka da se uspavan server probudi.
// Prijavljeni šalju Authorization, a takvi zahtjevi uvijek idu do servera.
module.exports = (req, res, next) => {
  if (!req.headers.authorization) {
    res.set('Cache-Control', 'public, max-age=0, s-maxage=30, stale-while-revalidate=604800, stale-if-error=604800');
  }
  next();
};
