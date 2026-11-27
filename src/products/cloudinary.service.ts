
import {
    Injectable,
    InternalServerErrorException,
  } from '@nestjs/common';
  
  import { v2 as cloudinary } from 'cloudinary';
  import { ConfigService } from '@nestjs/config';
  
  @Injectable()
  export class CloudinaryService {
    constructor(private readonly configService: ConfigService) {
      const cloudName = this.configService
        .get<string>('CLOUDINARY_CLOUD_NAME')
        ?.trim();
  
      const apiKey = this.configService
        .get<string>('CLOUDINARY_API_KEY')
        ?.trim();
  
      const apiSecret = this.configService
        .get<string>('CLOUDINARY_API_SECRET')
        ?.trim();
  
      console.log('CONFIGURAÇÃO CLOUDINARY:', {
        cloud_name: cloudName,
        api_key_configured: Boolean(apiKey),
        api_secret_configured: Boolean(apiSecret),
      });
  
      cloudinary.config({
        cloud_name: cloudName,
        api_key: apiKey,
        api_secret: apiSecret,
        secure: true,
      });
    }
    
  
    async uploadImage(file: Express.Multer.File): Promise<string> {
      if (!file) {
        throw new InternalServerErrorException(
          'Nenhuma imagem foi recebida.',
        );
      }
  
      return new Promise((resolve, reject) => {
        const upload = cloudinary.uploader.upload_stream(
          {
            folder: 'solar-move/products',
            resource_type: 'image',
          },
          (error, result) => {
            if (error || !result) {
              console.error('ERRO ORIGINAL CLOUDINARY:', error);
  
              reject(
                new InternalServerErrorException(
                  error?.message ||
                    'Não foi possível enviar a imagem ao Cloudinary.',
                ),
              );
              return;
            }
  
            resolve(result.secure_url);
          },
        );
  
        upload.end(file.buffer);
      });
    }
  }
  