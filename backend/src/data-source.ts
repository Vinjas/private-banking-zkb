import { DataSource } from 'typeorm';
import { dataSourceOptions } from './config/typeorm.config';

export default new DataSource(dataSourceOptions);

