import django.db.models.deletion
from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('accounts', '0001_initial'),
        ('colleges', '0036_add_performance_indexes'),
    ]

    operations = [
        migrations.AddField(
            model_name='paymentgatewayconfig',
            name='is_default',
            field=models.BooleanField(db_index=True, default=False),
        ),
        migrations.AddField(
            model_name='paymentgatewayconfig',
            name='salt',
            field=models.CharField(blank=True, default='', max_length=255),
        ),
        migrations.AlterField(
            model_name='paymentgatewayconfig',
            name='gateway',
            field=models.CharField(
                choices=[
                    ('razorpay', 'Razorpay'),
                    ('instamojo', 'Instamojo'),
                    ('payu', 'PayU'),
                    ('cashfree', 'Cashfree'),
                    ('stripe', 'Stripe'),
                    ('upi', 'UPI / Direct QR'),
                ],
                db_index=True,
                default='razorpay',
                max_length=32,
            ),
        ),
        migrations.AlterModelOptions(
            name='paymentgatewayconfig',
            options={'ordering': ['-is_default', '-is_active', '-updated_at']},
        ),
        migrations.AlterField(
            model_name='paymentrecord',
            name='owner',
            field=models.ForeignKey(
                blank=True,
                null=True,
                on_delete=django.db.models.deletion.CASCADE,
                related_name='payments',
                to='accounts.institutionowner',
            ),
        ),
        migrations.AddField(
            model_name='paymentrecord',
            name='gateway_order_id',
            field=models.CharField(blank=True, db_index=True, default='', max_length=120),
        ),
        migrations.AddField(
            model_name='paymentrecord',
            name='gateway_provider',
            field=models.CharField(blank=True, db_index=True, default='', max_length=32),
        ),
        migrations.AddField(
            model_name='paymentrecord',
            name='is_sandbox',
            field=models.BooleanField(db_index=True, default=True),
        ),
        migrations.AddField(
            model_name='paymentrecord',
            name='metadata',
            field=models.JSONField(blank=True, default=dict),
        ),
        migrations.AddField(
            model_name='paymentrecord',
            name='payer_email',
            field=models.CharField(blank=True, default='', max_length=160),
        ),
        migrations.AddField(
            model_name='paymentrecord',
            name='payer_name',
            field=models.CharField(blank=True, default='', max_length=160),
        ),
        migrations.AddField(
            model_name='paymentrecord',
            name='payer_phone',
            field=models.CharField(blank=True, default='', max_length=40),
        ),
        migrations.AddField(
            model_name='paymentrecord',
            name='purpose',
            field=models.CharField(db_index=True, default='subscription', max_length=64),
        ),
        migrations.AddField(
            model_name='paymentrecord',
            name='utr_number',
            field=models.CharField(blank=True, default='', max_length=64),
        ),
        migrations.AlterField(
            model_name='invoicerecord',
            name='owner',
            field=models.ForeignKey(
                blank=True,
                null=True,
                on_delete=django.db.models.deletion.CASCADE,
                related_name='invoices',
                to='accounts.institutionowner',
            ),
        ),
        migrations.AddField(
            model_name='invoicerecord',
            name='is_sandbox',
            field=models.BooleanField(db_index=True, default=True),
        ),
        migrations.AddField(
            model_name='invoicerecord',
            name='payer_email',
            field=models.CharField(blank=True, default='', max_length=160),
        ),
        migrations.AddField(
            model_name='invoicerecord',
            name='payer_name',
            field=models.CharField(blank=True, default='', max_length=160),
        ),
        migrations.AddField(
            model_name='plansettingsconfig',
            name='checkout_mode',
            field=models.CharField(default='multi', max_length=16),
        ),
    ]
