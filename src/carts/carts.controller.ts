
import {
    Body,
    Controller,
    Delete,
    Get,
    Param,
    Patch,
    Post,
    Req,
    UseGuards,
  } from '@nestjs/common'
  
  import { AuthGuard } from '@nestjs/passport'
  import { CartService } from './carts.service'
  
  type AuthenticatedRequest = {
    user: {
      sub: string
      role: 'ADMIN' | 'CUSTOMER'
    }
  }
  
  @Controller('cart')
  @UseGuards(AuthGuard('jwt'))
  export class CartController {
    constructor(private readonly cartService: CartService) {}
  
    // Consultar carrinho do cliente
    @Get()
    findMine(@Req() req: AuthenticatedRequest) {
      return this.cartService.findMine(req.user.sub)
    }
  
    // Adicionar produto ao carrinho
    @Post('items')
    addItem(
      @Req() req: AuthenticatedRequest,
      @Body()
      body: {
        productId: string
        quantity: number
        color: string
        size: string
      },
    ) {
      return this.cartService.addItem(req.user.sub, body)
    }
  
    // Atualizar quantidade
    @Patch('items/:itemId')
    updateItem(
      @Req() req: AuthenticatedRequest,
      @Param('itemId') itemId: string,
      @Body('quantity') quantity: number,
    ) {
      return this.cartService.updateItem(
        req.user.sub,
        itemId,
        quantity,
      )
    }
  
    // Remover produto
    @Delete('items/:itemId')
    removeItem(
      @Req() req: AuthenticatedRequest,
      @Param('itemId') itemId: string,
    ) {
      return this.cartService.removeItem(req.user.sub, itemId)
    }
  
    // Esvaziar carrinho
    @Delete()
    clear(@Req() req: AuthenticatedRequest) {
      return this.cartService.clear(req.user.sub)
    }
  }
  