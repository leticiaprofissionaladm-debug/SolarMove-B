import {
  Injectable,
  ConflictException,
  UnauthorizedException,
  NotFoundException,
  BadRequestException,
  Logger,
} from '@nestjs/common'
import { JwtService } from '@nestjs/jwt'
import * as crypto from 'crypto'
import * as bcrypt from 'bcrypt'
import * as nodemailer from 'nodemailer'
import { PrismaService } from '../prisma/prisma.service'
import { RegisterDto } from './dto/register.dto'
import { LoginDto } from './dto/login.dto'

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name)

  constructor(
    private prisma: PrismaService,
    private jwtService: JwtService,
  ) {}

  private createMailer() {
    const port = Number(process.env.MAIL_PORT || 587)
    return nodemailer.createTransport({
      host: process.env.MAIL_HOST,
      port,
      secure: port === 465,
      auth: {
        user: process.env.MAIL_USER,
        pass: process.env.MAIL_PASS,
      },
    })
  }

  private async sendResetPasswordEmail(
    user: { name: string; email: string },
    resetLink: string,
  ): Promise<void> {
    const htmlContent = `
      <p>Olá, ${user.name}.</p>
      <p>Recebemos uma solicitação para redefinir a senha da sua conta na Solar Move.</p>
      <p><a href="${resetLink}">Clique aqui para criar uma nova senha</a></p>
      <p>Este link expira em 15 minutos. Se você não solicitou, ignore este e-mail.</p>
    `

    const brevoApiKey = process.env.BREVO_API_KEY?.trim()

    if (brevoApiKey) {
      const senderEmail = (
        process.env.BREVO_SENDER_EMAIL || 'solarmoveoficial@gmail.com'
      ).trim()
      const senderName = (
        process.env.BREVO_SENDER_NAME || 'Solar Move'
      ).trim()

      const response = await fetch('https://api.brevo.com/v3/smtp/email', {
        method: 'POST',
        headers: {
          'api-key': brevoApiKey,
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({
          sender: {
            name: senderName,
            email: senderEmail,
          },
          to: [
            {
              email: user.email,
              name: user.name,
            },
          ],
          subject: 'Recuperação de senha — Solar Move',
          htmlContent,
        }),
      })

      const responseText = await response.text()

      if (!response.ok) {
        throw new Error(`Brevo HTTP ${response.status}: ${responseText}`)
      }

      this.logger.log(
        `E-mail de recuperação enviado via Brevo para ${user.email} (status ${response.status}).`,
      )
      return
    }

    if (process.env.MAIL_HOST && process.env.MAIL_USER && process.env.MAIL_PASS) {
      const from = process.env.MAIL_FROM || process.env.MAIL_USER
      const transporter = this.createMailer()
      await transporter.sendMail({
        from,
        to: user.email,
        subject: 'Recuperação de senha — Solar Move',
        html: htmlContent,
      })
      this.logger.log(`E-mail de recuperação enviado via SMTP para ${user.email}.`)
      return
    }

    this.logger.log(
      `Solicitação de redefinição de senha processada para ${user.email}.`,
    )
  }

  async register(dto: RegisterDto) {
    const cleanEmail = dto.email.trim().toLowerCase()
    const existingUser = await this.prisma.user.findUnique({
      where: { email: cleanEmail },
    })

    if (existingUser) {
      throw new ConflictException('E-mail já cadastrado.')
    }

    const hashedPassword = await bcrypt.hash(dto.password, 12)

    const user = await this.prisma.user.create({
      data: {
        name: dto.name.trim(),
        email: cleanEmail,
        password: hashedPassword,
        phone: dto.phone,
        role: 'CUSTOMER',
      },
    })

    return {
      message: 'Conta criada com sucesso!',
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role,
      },
      access_token: await this.generateToken(user),
    }
  }

  async registerAdmin(dto: RegisterDto) {
    const cleanEmail = dto.email.trim().toLowerCase()
    const existingUser = await this.prisma.user.findUnique({
      where: { email: cleanEmail },
    })

    if (existingUser) {
      throw new ConflictException('E-mail já cadastrado.')
    }

    const hashedPassword = await bcrypt.hash(dto.password, 12)

    const user = await this.prisma.user.create({
      data: {
        name: dto.name.trim(),
        email: cleanEmail,
        password: hashedPassword,
        phone: dto.phone,
        role: 'ADMIN',
      },
    })

    return {
      message: 'Conta administrativa criada com sucesso!',
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role,
      },
      access_token: await this.generateToken(user),
    }
  }

  async login(dto: LoginDto) {
    const cleanEmail = dto.email.trim().toLowerCase()
    const user = await this.prisma.user.findUnique({
      where: { email: cleanEmail },
    })

    if (!user || !user.active) {
      throw new UnauthorizedException('E-mail ou senha inválidos.')
    }

    const passwordValid = await bcrypt.compare(
      dto.password,
      user.password,
    )

    if (!passwordValid) {
      throw new UnauthorizedException('E-mail ou senha inválidos.')
    }

    return {
      message: 'Login realizado com sucesso!',
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role,
      },
      access_token: await this.generateToken(user),
    }
  }

  async getProfile(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        role: true,
        active: true,
      },
    })

    if (!user || !user.active) {
      throw new NotFoundException('Usuário não encontrado.')
    }

    return {
      id: user.id,
      name: user.name,
      email: user.email,
      phone: user.phone,
      role: user.role,
    }
  }

  async forgotPassword(email: string) {
    const cleanEmail = email.trim().toLowerCase()
    const genericResponse = {
      message:
        'Se este e-mail estiver cadastrado, enviaremos um link para redefinir sua senha.',
    }

    const user = await this.prisma.user.findUnique({
      where: { email: cleanEmail },
    })

    if (!user || !user.active) {
      return genericResponse
    }

    const rawToken = crypto.randomBytes(32).toString('hex')
    const tokenHash = crypto
      .createHash('sha256')
      .update(rawToken)
      .digest('hex')
    const expiresAt = new Date(Date.now() + 15 * 60 * 1000)

    await this.prisma.user.update({
      where: { id: user.id },
      data: {
        resetPasswordToken: tokenHash,
        resetPasswordExpires: expiresAt,
      },
    })

    const baseUrl = (process.env.FRONTEND_URL || 'http://localhost:5173').replace(
      /\/+$/,
      '',
    )
    const resetLink = `${baseUrl}/reset-password?token=${rawToken}`

    try {
      await this.sendResetPasswordEmail(user, resetLink)
    } catch (error) {
      this.logger.error(
        `Falha ao enviar e-mail de recuperação para ${user.email}`,
        error instanceof Error ? error.stack : String(error),
      )
    }

    return genericResponse
  }

  async resetPassword(token: string, newPassword: string) {
    const cleanToken = token?.trim()
    if (!cleanToken) {
      throw new BadRequestException('Token inválido ou expirado.')
    }

    if (!newPassword || newPassword.trim().length < 6) {
      throw new BadRequestException(
        'A nova senha deve ter pelo menos 6 caracteres.',
      )
    }

    const tokenHash = crypto
      .createHash('sha256')
      .update(cleanToken)
      .digest('hex')

    const now = new Date()
    const user = await this.prisma.user.findFirst({
      where: {
        resetPasswordToken: tokenHash,
        resetPasswordExpires: { gt: now },
      },
    })

    if (!user) {
      throw new BadRequestException('Link inválido ou expirado.')
    }

    const hashedPassword = await bcrypt.hash(newPassword, 12)

    const consumed = await this.prisma.user.updateMany({
      where: {
        id: user.id,
        resetPasswordToken: tokenHash,
        resetPasswordExpires: { gt: new Date() },
      },
      data: {
        password: hashedPassword,
        resetPasswordToken: null,
        resetPasswordExpires: null,
      },
    })

    if (consumed.count !== 1) {
      throw new BadRequestException('Link inválido ou expirado.')
    }

    return {
      message: 'Senha redefinida com sucesso. Você já pode fazer login.',
    }
  }

  private generateToken(user: {
    id: string
    email: string
    role: string
  }) {
    return this.jwtService.signAsync({
      sub: user.id,
      email: user.email,
      role: user.role,
    })
  }
}