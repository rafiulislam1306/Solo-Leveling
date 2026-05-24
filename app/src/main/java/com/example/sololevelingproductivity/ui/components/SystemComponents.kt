package com.example.sololevelingproductivity.ui.components

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxScope
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.Divider
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.shadow
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.compose.ui.window.Dialog
import androidx.compose.ui.window.DialogProperties
import com.example.sololevelingproductivity.theme.BorderGray
import com.example.sololevelingproductivity.theme.SystemBlue
import com.example.sololevelingproductivity.theme.SystemCardBg
import com.example.sololevelingproductivity.theme.SystemCyan
import com.example.sololevelingproductivity.theme.TextGray
import com.example.sololevelingproductivity.theme.TextWhite

@Composable
fun SystemCard(
    modifier: Modifier = Modifier,
    glowColor: Color = SystemCyan,
    content: @Composable ColumnScope.() -> Unit
) {
    Card(
        modifier = modifier
            .shadow(
                elevation = 8.dp,
                shape = RoundedCornerShape(12.dp),
                ambientColor = glowColor.copy(alpha = 0.2f),
                spotColor = glowColor.copy(alpha = 0.4f)
            )
            .border(
                BorderStroke(1.dp, Brush.verticalGradient(listOf(glowColor, BorderGray))),
                shape = RoundedCornerShape(12.dp)
            ),
        colors = CardDefaults.cardColors(containerColor = SystemCardBg),
        shape = RoundedCornerShape(12.dp)
    ) {
        Column(
            modifier = Modifier.padding(16.dp),
            content = content
        )
    }
}

interface ColumnScope : androidx.compose.foundation.layout.ColumnScope

@Composable
fun SystemProgressBar(
    progress: Float, // 0f to 1f
    modifier: Modifier = Modifier,
    barColor: Color = SystemCyan,
    height: Dp = 8.dp
) {
    val coercedProgress = progress.coerceIn(0f, 1f)
    Box(
        modifier = modifier
            .fillMaxWidth()
            .height(height)
            .clip(RoundedCornerShape(height / 2))
            .background(Color(0xFF141F33))
            .border(0.5.dp, BorderGray, RoundedCornerShape(height / 2))
    ) {
        if (coercedProgress > 0f) {
            Box(
                modifier = Modifier
                    .fillMaxWidth(coercedProgress)
                    .height(height)
                    .clip(RoundedCornerShape(height / 2))
                    .background(
                        Brush.horizontalGradient(
                            listOf(SystemBlue, barColor)
                        )
                    )
            )
        }
    }
}

@Composable
fun SystemButton(
    text: String,
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
    enabled: Boolean = true,
    glowColor: Color = SystemCyan
) {
    Button(
        onClick = onClick,
        enabled = enabled,
        modifier = modifier
            .shadow(
                elevation = if (enabled) 4.dp else 0.dp,
                shape = RoundedCornerShape(8.dp),
                ambientColor = glowColor.copy(alpha = 0.2f),
                spotColor = glowColor.copy(alpha = 0.4f)
            )
            .border(
                BorderStroke(
                    1.dp,
                    if (enabled) glowColor else BorderGray
                ),
                shape = RoundedCornerShape(8.dp)
            ),
        colors = ButtonDefaults.buttonColors(
            containerColor = if (enabled) Color(0xFF13223A) else Color(0xFF0F1626),
            contentColor = if (enabled) SystemCyan else TextGray,
            disabledContainerColor = Color(0xFF0F1626),
            disabledContentColor = TextGray
        ),
        shape = RoundedCornerShape(8.dp)
    ) {
        Text(
            text = text,
            style = MaterialTheme.typography.labelLarge
        )
    }
}

@Composable
fun SystemDivider(
    modifier: Modifier = Modifier,
    glowColor: Color = SystemBlue
) {
    Box(
        modifier = modifier
            .fillMaxWidth()
            .height(1.dp)
            .background(
                Brush.horizontalGradient(
                    listOf(Color.Transparent, glowColor, Color.Transparent)
                )
            )
    )
}

@Composable
fun SystemHeader(
    title: String,
    modifier: Modifier = Modifier
) {
    Column(modifier = modifier.fillMaxWidth()) {
        Text(
            text = "◀ $title ▶",
            style = MaterialTheme.typography.headlineMedium,
            color = SystemCyan,
            modifier = Modifier.align(Alignment.CenterHorizontally)
        )
        Spacer(modifier = Modifier.height(8.dp))
        SystemDivider(glowColor = SystemCyan)
    }
}

@Composable
fun SystemDialog(
    onDismissRequest: () -> Unit,
    title: String,
    content: @Composable BoxScope.() -> Unit
) {
    Dialog(
        onDismissRequest = onDismissRequest,
        properties = DialogProperties(usePlatformDefaultWidth = false)
    ) {
        Surface(
            modifier = Modifier
                .fillMaxWidth(0.9f)
                .border(1.dp, SystemCyan, RoundedCornerShape(12.dp))
                .shadow(12.dp, RoundedCornerShape(12.dp), ambientColor = SystemCyan.copy(alpha = 0.2f)),
            color = SystemCardBg,
            shape = RoundedCornerShape(12.dp)
        ) {
            Column(modifier = Modifier.padding(16.dp)) {
                Text(
                    text = "[ $title ]",
                    style = MaterialTheme.typography.titleLarge,
                    color = SystemCyan,
                    modifier = Modifier.align(Alignment.CenterHorizontally)
                )
                Spacer(modifier = Modifier.height(12.dp))
                SystemDivider(glowColor = SystemCyan)
                Spacer(modifier = Modifier.height(16.dp))
                Box(modifier = Modifier.fillMaxWidth()) {
                    content()
                }
            }
        }
    }
}
