'use server'

import { revalidatePath } from 'next/cache'
import { prisma } from '@/lib/prisma'
import { isStaff } from '@/lib/staff'
import { deliver } from './dispatch'

/** Put a failed message back in the queue and try it again. */
export async function retryNotification(formData: FormData): Promise<void> {
  if (!(await isStaff())) return
  const id = String(formData.get('notificationId') ?? '')
  if (!id) return

  const row = await prisma.notification.findUnique({ where: { id } })
  if (!row || row.status === 'SENT') return

  await deliver(id)
  revalidatePath('/outbox')
}

/** Retry every failed message in one go. */
export async function retryAllFailed(): Promise<void> {
  if (!(await isStaff())) return
  const failed = await prisma.notification.findMany({
    where: { status: 'FAILED' },
    select: { id: true },
    take: 50,
  })
  for (const row of failed) await deliver(row.id)
  revalidatePath('/outbox')
}
