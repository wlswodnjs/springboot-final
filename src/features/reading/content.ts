import springboot from '../../../materials/reading/springboot.txt?raw';
import javaproject from '../../../materials/reading/javaproject.txt?raw';
import { parseReadings } from './reading';

export const stories = {
  ...parseReadings(springboot),
  ...parseReadings(javaproject),
};
