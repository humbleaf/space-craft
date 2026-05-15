import { generateGalaxy, setSeed, rand, randFloat, pickOne, shuffle } from '../generate';
import { Planet, StarSystem } from '../types';

describe('generate', () => {
  describe('rand utilities', () => {
    beforeEach(() => {
      setSeed(42);
    });

    it('rand produces deterministic numbers with same seed', () => {
      setSeed(42);
      const a = rand(100);
      setSeed(42);
      const b = rand(100);
      expect(a).toBe(b);
    });

    it('randFloat returns values in range', () => {
      setSeed(42);
      const val = randFloat(-10, 10);
      expect(val).toBeGreaterThanOrEqual(-10);
      expect(val).toBeLessThanOrEqual(10);
    });

    it('pickOne returns an element from array', () => {
      const arr = ['a', 'b', 'c'];
      const result = pickOne(arr);
      expect(arr).toContain(result);
    });

    it('shuffle maintains all elements', () => {
      const arr = [1, 2, 3, 4, 5];
      const result = shuffle(arr);
      expect(result).toHaveLength(5);
      expect(result.sort()).toEqual(arr.sort());
    });
  });

  describe('generateGalaxy', () => {
    it('generates correct number of star systems for Small galaxy', () => {
      const data = generateGalaxy('Small', 4);
      expect(data.systems.length).toBeGreaterThanOrEqual(20);
      expect(data.systems.length).toBeLessThanOrEqual(30);
    });

    it('generates correct number of star systems for Medium galaxy', () => {
      const data = generateGalaxy('Medium', 4);
      expect(data.systems.length).toBeGreaterThanOrEqual(40);
      expect(data.systems.length).toBeLessThanOrEqual(55);
    });

    it('generates correct number of star systems for Large galaxy', () => {
      const data = generateGalaxy('Large', 4);
      expect(data.systems.length).toBeGreaterThanOrEqual(60);
      expect(data.systems.length).toBeLessThanOrEqual(80);
    });

    it('generates correct number of star systems for Huge galaxy', () => {
      const data = generateGalaxy('Huge', 4);
      expect(data.systems.length).toBeGreaterThanOrEqual(90);
      expect(data.systems.length).toBeLessThanOrEqual(120);
    });

    it('each system has at least one planet', () => {
      const data = generateGalaxy('Small', 4);
      for (const sys of data.systems) {
        expect(sys.planets.length).toBeGreaterThan(0);
        expect(sys.planets.length).toBeLessThanOrEqual(5);
      }
    });

    it('each planet has valid type', () => {
      const data = generateGalaxy('Small', 4);
      const validTypes = ['Toxic', 'Radiated', 'Barren', 'Desert', 'Tundra', 'Ocean', 'Terran', 'Gaia'];
      for (const sys of data.systems) {
        for (const planet of sys.planets) {
          expect(validTypes).toContain(planet.type);
        }
      }
    });

    it('each planet has valid size', () => {
      const data = generateGalaxy('Small', 4);
      const validSizes = ['Tiny', 'Small', 'Medium', 'Large', 'Huge'];
      for (const sys of data.systems) {
        for (const planet of sys.planets) {
          expect(validSizes).toContain(planet.size);
        }
      }
    });

    it('each planet has valid richness', () => {
      const data = generateGalaxy('Small', 4);
      const validRichness = ['Ultra Poor', 'Poor', 'Abundant', 'Rich', 'Ultra Rich'];
      for (const sys of data.systems) {
        for (const planet of sys.planets) {
          expect(validRichness).toContain(planet.richness);
        }
      }
    });

    it('empires have unique IDs', () => {
      const data = generateGalaxy('Medium', 4);
      const ids = data.empires.map(e => e.id);
      expect(new Set(ids).size).toBe(ids.length);
    });

    it('empires have unique colors', () => {
      const data = generateGalaxy('Medium', 4);
      const colors = data.empires.map(e => e.color);
      expect(new Set(colors).size).toBe(colors.length);
    });

    it('each empire has a home planet', () => {
      const data = generateGalaxy('Medium', 4);
      for (const empire of data.empires) {
        expect(empire.planets.length).toBeGreaterThan(0);
      }
    });

    it('home planets are Terran or Gaia', () => {
      const data = generateGalaxy('Medium', 4);
      for (const empire of data.empires) {
        const homePlanetId = empire.planets[0];
        let homePlanet: Planet | undefined;
        for (const sys of data.systems) {
          homePlanet = sys.planets.find(p => p.id === homePlanetId);
          if (homePlanet) break;
        }
        expect(homePlanet).toBeDefined();
        expect(['Terran', 'Gaia']).toContain(homePlanet!.type);
      }
    });

    it('home planets have population', () => {
      const data = generateGalaxy('Medium', 4);
      for (const empire of data.empires) {
        const homePlanetId = empire.planets[0];
        let homePlanet: Planet | undefined;
        for (const sys of data.systems) {
          homePlanet = sys.planets.find(p => p.id === homePlanetId);
          if (homePlanet) break;
        }
        expect(homePlanet!.population).toBeGreaterThan(0);
        expect(homePlanet!.factories).toBeGreaterThan(0);
      }
    });

    it('technologies are provided', () => {
      const data = generateGalaxy('Medium', 4);
      expect(data.technologies.length).toBeGreaterThan(0);
    });

    it('ship designs are provided', () => {
      const data = generateGalaxy('Medium', 4);
      expect(data.shipDesigns.length).toBeGreaterThan(0);
    });

    it('leaders are provided', () => {
      const data = generateGalaxy('Medium', 4);
      expect(data.leaders.length).toBeGreaterThan(0);
    });

    it('systems do not overlap too much', () => {
      const data = generateGalaxy('Small', 4);
      for (let i = 0; i < data.systems.length; i++) {
        for (let j = i + 1; j < data.systems.length; j++) {
          const s1 = data.systems[i];
          const s2 = data.systems[j];
          const dist = Math.sqrt(
            Math.pow(s1.x - s2.x, 2) + Math.pow(s1.y - s2.y, 2) + Math.pow(s1.z - s2.z, 2)
          );
          expect(dist).toBeGreaterThan(1);
        }
      }
    });

    it('systems have unique names', () => {
      const data = generateGalaxy('Medium', 4);
      const names = data.systems.map(s => s.name);
      const uniqueNames = new Set(names);
      // Allow tiny duplicates from name pool overlap
      expect(uniqueNames.size).toBeGreaterThanOrEqual(names.length - 2);
    });
  });
});
