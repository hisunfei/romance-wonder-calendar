import createAstronomyFlow from './astronomy.js';
import solarTermFlow from './solar-term.js';
import phenologyFlow from './phenology.js';
import classicFlow from './classic.js';
import tideFlow from './tide.js';
import cityFlow from './city.js';
import weatherFlow from './weather.js';
import personalFlow from './personal.js';

/** 所有流的注册表。新增一条流，只需在这里加一行。 */
export function createAllFlows(dataset = {}) {
  return [
    createAstronomyFlow(dataset.events || []),
    solarTermFlow,
    phenologyFlow,
    classicFlow,
    tideFlow,
    cityFlow,
    weatherFlow,
    personalFlow
  ];
}

export {
  createAstronomyFlow,
  solarTermFlow,
  phenologyFlow,
  classicFlow,
  tideFlow,
  cityFlow,
  weatherFlow,
  personalFlow
};

export default createAllFlows;
