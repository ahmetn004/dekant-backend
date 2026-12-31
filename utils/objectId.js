// Samo tekst: niz ili objekat bi se pri poređenju sa izrazom pretvorio u tekst i prošao.
module.exports = (value) => typeof value === 'string' && /^[a-f\d]{24}$/i.test(value);
