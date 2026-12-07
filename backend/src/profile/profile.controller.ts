import {
  BadRequestException, Body, Controller, Delete, Get, Patch, Post, Req, UploadedFile, UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiBearerAuth, ApiBody, ApiConsumes, ApiTags } from '@nestjs/swagger';
import { assertSignature } from '../common/file-signature';
import { imageUpload } from '../common/image-upload';
import { Roles } from '../common/roles.decorator';
import { ChangePasswordDto, UpdateProfileDto } from './profile.dto';
import { ProfileService } from './profile.service';

@ApiTags('profile')
@ApiBearerAuth()
@Controller('profile')
export class ProfileController {
  constructor(private service: ProfileService) {}

  @Roles('admin', 'user') @Get()
  get(@Req() req: any) { return this.service.get(req.user.sub); }

  @Roles('admin', 'user') @Patch()
  update(@Req() req: any, @Body() dto: UpdateProfileDto) { return this.service.update(req.user.sub, dto); }

  @Roles('admin', 'user') @Post('password')
  changePassword(@Req() req: any, @Body() dto: ChangePasswordDto) {
    return this.service.changePassword(req.user.sub, dto);
  }

  @Roles('admin', 'user') @Post('avatar')
  @ApiConsumes('multipart/form-data')
  @ApiBody({ schema: { type: 'object', properties: { file: { type: 'string', format: 'binary' } } } })
  @UseInterceptors(FileInterceptor('file', imageUpload('avatars')))
  uploadAvatar(@Req() req: any, @UploadedFile() file: Express.Multer.File) {
    if (!file) throw new BadRequestException('Rasm fayli kerak (jpg, png yoki webp)');
    assertSignature(file.path, 'image', "Fayl haqiqiy jpg, png yoki webp rasm emas");
    return this.service.setAvatar(req.user.sub, file.filename);
  }

  @Roles('admin', 'user') @Delete('avatar')
  removeAvatar(@Req() req: any) { return this.service.removeAvatar(req.user.sub); }
}
