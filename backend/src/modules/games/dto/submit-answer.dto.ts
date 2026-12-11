import { IsString, MaxLength, MinLength } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class SubmitAnswerDto {
  @ApiProperty({ description: 'ID of the question being answered' })
  @IsString()
  @MinLength(1)
  questionId: string;

  @ApiProperty({
    description:
      'Selected option ID (for choice mode) or typed answer text (for type mode)',
    example: 'Brasilia',
  })
  @IsString()
  @MinLength(1)
  @MaxLength(200)
  answer: string;
}
