import { Meridian, AcupuncturePoint, AnimationState, DEPTH_ZONES, computeDepthStatus, ManipulationMethod, MANIPULATION_MODELS } from '../../shared/types.js';

interface RenderOptions {
  showMeridians: boolean;
  showPoints: boolean;
  showLabels: boolean;
  zoom: number;
  panOffset: { x: number; y: number };
  selectedPointId: string | null;
  activePointIds: string[];
  animationState: AnimationState;
  manipulationMethod?: ManipulationMethod | null;
  previewRiskLevel?: 'safe' | 'caution' | 'danger' | null;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
}

export class CanvasRenderer {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private width: number;
  private height: number;
  private particles: Particle[] = [];
  private time = 0;
  private currentManipMethod: ManipulationMethod | null = null;
  private currentManipAmplitude: number = 0.5;

  private readonly colors = {
    background: '#1A1A1A',
    backgroundGradient: ['#2D1F14', '#1A120B'],
    bronze: '#B87333',
    bronzeLight: '#D4A574',
    bronzeDark: '#8B5A2B',
    meridian: '#D4AF37',
    meridianGlow: '#FFD700',
    point: '#4A90A4',
    pointActive: '#00FFFF',
    pointSelected: '#FF6B6B',
    needle: '#C0C0C0',
    needleTip: '#E8E8E8',
    deqi: '#FF6B6B',
    tissue: ['#FFE4C4', '#FFDAB9', '#F5DEB3', '#DEB887', '#D2691E'],
  };

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d')!;
    this.width = canvas.width;
    this.height = canvas.height;
  }

  resize(width: number, height: number): void {
    this.width = width;
    this.height = height;
    this.canvas.width = width;
    this.canvas.height = height;
  }

  render(
    meridians: Meridian[],
    points: AcupuncturePoint[],
    options: RenderOptions
  ): void {
    this.time += 0.016;
    const { zoom, panOffset } = options;
    this.currentManipMethod = options.manipulationMethod || null;

    this.ctx.save();
    this.ctx.clearRect(0, 0, this.width, this.height);

    this.drawBackground();

    this.ctx.save();
    this.ctx.translate(this.width / 2 + panOffset.x, this.height / 2 + panOffset.y);
    this.ctx.scale(zoom, zoom);
    this.ctx.translate(-250, -400);

    this.drawBronzeFigure();

    if (options.showMeridians) {
      this.drawMeridians(meridians, options);
    }

    if (options.showPoints) {
      this.drawPoints(points, options);
    }

    if (options.selectedPointId && options.animationState.currentDepth > 0) {
      const selectedPoint = points.find((p) => p.id === options.selectedPointId);
      if (selectedPoint) {
        this.drawNeedle(selectedPoint, options.animationState);
        this.drawTissueLayers(selectedPoint, options.animationState);
      }
    }

    this.updateAndDrawParticles();

    this.ctx.restore();
    this.ctx.restore();
  }

  private drawBackground(): void {
    const gradient = this.ctx.createRadialGradient(
      this.width / 2,
      this.height / 2,
      0,
      this.width / 2,
      this.height / 2,
      Math.max(this.width, this.height) / 2
    );
    gradient.addColorStop(0, '#2D1F14');
    gradient.addColorStop(0.7, '#1A120B');
    gradient.addColorStop(1, '#0D0907');
    this.ctx.fillStyle = gradient;
    this.ctx.fillRect(0, 0, this.width, this.height);

    this.ctx.globalAlpha = 0.03;
    for (let i = 0; i < 500; i++) {
      const x = Math.random() * this.width;
      const y = Math.random() * this.height;
      const size = Math.random() * 2;
      this.ctx.fillStyle = '#8B7355';
      this.ctx.fillRect(x, y, size, size);
    }
    this.ctx.globalAlpha = 1;

    this.ctx.strokeStyle = '#8B5A2B';
    this.ctx.lineWidth = 4;
    this.ctx.globalAlpha = 0.3;
    this.drawRoundedRect(20, 20, this.width - 40, this.height - 40, 10);
    this.ctx.stroke();
    this.ctx.globalAlpha = 1;
  }

  private drawRoundedRect(x: number, y: number, w: number, h: number, r: number): void {
    this.ctx.beginPath();
    this.ctx.moveTo(x + r, y);
    this.ctx.lineTo(x + w - r, y);
    this.ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    this.ctx.lineTo(x + w, y + h - r);
    this.ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    this.ctx.lineTo(x + r, y + h);
    this.ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    this.ctx.lineTo(x, y + r);
    this.ctx.quadraticCurveTo(x, y, x + r, y);
    this.ctx.closePath();
  }

  private drawBronzeFigure(): void {
    const ctx = this.ctx;

    ctx.save();

    const bodyGradient = ctx.createRadialGradient(250, 400, 50, 250, 400, 400);
    bodyGradient.addColorStop(0, '#D4A574');
    bodyGradient.addColorStop(0.5, '#B87333');
    bodyGradient.addColorStop(1, '#8B5A2B');

    ctx.fillStyle = bodyGradient;
    ctx.strokeStyle = '#6B4423';
    ctx.lineWidth = 2;

    this.drawHead();
    this.drawTorso();
    this.drawArms();
    this.drawLegs();

    ctx.globalAlpha = 0.3;
    ctx.strokeStyle = '#D4A574';
    ctx.lineWidth = 1;
    for (let i = 0; i < 20; i++) {
      const offset = (this.time * 10 + i * 30) % 800;
      ctx.beginPath();
      ctx.moveTo(150, 100 + offset);
      ctx.quadraticCurveTo(250, 120 + offset, 350, 100 + offset);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;

    ctx.restore();
  }

  private drawHead(): void {
    const ctx = this.ctx;
    ctx.save();

    ctx.beginPath();
    ctx.ellipse(250, 90, 45, 55, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.ellipse(250, 160, 30, 20, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#6B4423';
    ctx.beginPath();
    ctx.ellipse(230, 85, 8, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(270, 85, 8, 5, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.beginPath();
    ctx.arc(250, 110, 8, 0, Math.PI);
    ctx.stroke();

    ctx.restore();
  }

  private drawTorso(): void {
    const ctx = this.ctx;
    ctx.save();

    ctx.beginPath();
    ctx.moveTo(220, 180);
    ctx.lineTo(190, 280);
    ctx.lineTo(195, 450);
    ctx.lineTo(225, 480);
    ctx.lineTo(275, 480);
    ctx.lineTo(305, 450);
    ctx.lineTo(310, 280);
    ctx.lineTo(280, 180);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(250, 180);
    ctx.lineTo(250, 480);
    ctx.globalAlpha = 0.3;
    ctx.stroke();
    ctx.globalAlpha = 1;

    ctx.restore();
  }

  private drawArms(): void {
    const ctx = this.ctx;
    ctx.save();

    ctx.beginPath();
    ctx.moveTo(190, 190);
    ctx.lineTo(140, 280);
    ctx.lineTo(120, 380);
    ctx.lineTo(115, 480);
    ctx.lineTo(135, 490);
    ctx.lineTo(155, 390);
    ctx.lineTo(175, 290);
    ctx.lineTo(210, 210);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(310, 190);
    ctx.lineTo(360, 280);
    ctx.lineTo(380, 380);
    ctx.lineTo(385, 480);
    ctx.lineTo(365, 490);
    ctx.lineTo(345, 390);
    ctx.lineTo(325, 290);
    ctx.lineTo(290, 210);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.restore();
  }

  private drawLegs(): void {
    const ctx = this.ctx;
    ctx.save();

    ctx.beginPath();
    ctx.moveTo(200, 480);
    ctx.lineTo(190, 580);
    ctx.lineTo(185, 680);
    ctx.lineTo(180, 760);
    ctx.lineTo(205, 765);
    ctx.lineTo(215, 680);
    ctx.lineTo(225, 580);
    ctx.lineTo(245, 485);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(255, 485);
    ctx.lineTo(275, 580);
    ctx.lineTo(285, 680);
    ctx.lineTo(295, 760);
    ctx.lineTo(320, 765);
    ctx.lineTo(315, 680);
    ctx.lineTo(310, 580);
    ctx.lineTo(300, 480);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.restore();
  }

  private drawMeridians(meridians: Meridian[], options: RenderOptions): void {
    const ctx = this.ctx;

    meridians.forEach((meridian) => {
      if (meridian.path.length < 2) return;

      const isActive = options.animationState.activePoints.some((p) =>
        meridian.points.includes(p)
      );

      ctx.save();

      ctx.strokeStyle = meridian.color;
      ctx.lineWidth = isActive ? 3 : 2;

      if (isActive) {
        ctx.shadowColor = meridian.color;
        ctx.shadowBlur = 15 + Math.sin(this.time * 5) * 5;
      }

      ctx.beginPath();
      ctx.moveTo(meridian.path[0].x, meridian.path[0].y);

      for (let i = 1; i < meridian.path.length; i++) {
        const xc = (meridian.path[i].x + meridian.path[i - 1].x) / 2;
        const yc = (meridian.path[i].y + meridian.path[i - 1].y) / 2;
        ctx.quadraticCurveTo(meridian.path[i - 1].x, meridian.path[i - 1].y, xc, yc);
      }
      ctx.stroke();

      if (isActive) {
        const progress = options.animationState.propagationProgress;
        const totalLength = meridian.path.length - 1;
        const currentIndex = Math.floor(progress * totalLength);
        const segmentProgress = (progress * totalLength) % 1;

        if (currentIndex < meridian.path.length - 1) {
          const start = meridian.path[currentIndex];
          const end = meridian.path[Math.min(currentIndex + 1, meridian.path.length - 1)];
          const x = start.x + (end.x - start.x) * segmentProgress;
          const y = start.y + (end.y - start.y) * segmentProgress;

          for (let i = 0; i < 3; i++) {
            this.particles.push({
              x: x + (Math.random() - 0.5) * 10,
              y: y + (Math.random() - 0.5) * 10,
              vx: (Math.random() - 0.5) * 2,
              vy: (Math.random() - 0.5) * 2,
              life: 1,
              maxLife: 1,
              size: 3 + Math.random() * 3,
              color: meridian.color,
            });
          }
        }
      }

      ctx.shadowBlur = 0;
      ctx.restore();
    });
  }

  private drawPoints(points: AcupuncturePoint[], options: RenderOptions): void {
    const ctx = this.ctx;

    points.forEach((point) => {
      const isSelected = point.id === options.selectedPointId;
      const isActive = options.activePointIds.includes(point.id);
      const pulse = Math.sin(this.time * 3 + point.position.x * 0.1) * 0.3 + 0.7;

      ctx.save();
      ctx.translate(point.position.x, point.position.y);

      const baseRadius = isSelected ? 8 : isActive ? 6 : 4;
      const radius = baseRadius * (isActive ? pulse : 1);

      if (isActive || isSelected) {
        ctx.shadowColor = isSelected ? this.colors.pointSelected : this.colors.pointActive;
        ctx.shadowBlur = 15;
      }

      const gradient = ctx.createRadialGradient(0, 0, 0, 0, 0, radius * 2);
      gradient.addColorStop(0, isSelected ? '#FF6B6B' : isActive ? '#00FFFF' : this.colors.point);
      gradient.addColorStop(1, isSelected ? '#CC5555' : isActive ? '#0088AA' : '#2A5060');

      ctx.fillStyle = gradient;
      ctx.beginPath();
      ctx.arc(0, 0, radius, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = isSelected ? '#FFFFFF' : '#88FFFF';
      ctx.lineWidth = 1;
      ctx.stroke();

      if (options.showLabels && (isSelected || isActive)) {
        ctx.shadowBlur = 0;
        ctx.fillStyle = '#FFFFFF';
        ctx.font = 'bold 11px "SimSun", serif';
        ctx.textAlign = 'center';
        ctx.fillText(point.name, 0, -radius - 8);
        ctx.fillStyle = '#D4AF37';
        ctx.font = '9px Arial';
        ctx.fillText(point.code, 0, radius + 14);
      }

      ctx.restore();
    });
  }

  private drawNeedle(point: AcupuncturePoint, animState: AnimationState): void {
    const ctx = this.ctx;
    const { currentDepth, needleAngle } = animState;

    const maxDepth = point.depth.max * 50;
    const needleLength = 60 + currentDepth * 50;
    const angleRad = ((90 - needleAngle) * Math.PI) / 180;

    const manipMethod = this.currentManipMethod;

    ctx.save();
    ctx.translate(point.position.x, point.position.y);
    ctx.rotate(angleRad);

    let oscillation = 0;
    let rotation = 0;
    if (manipMethod === 'tiCha' && animState.isPlaying) {
      oscillation = Math.sin(this.time * 8) * 3 * (this.currentManipAmplitude || 0.5);
    }
    if (manipMethod === 'nianZhuan' && animState.isPlaying) {
      rotation = Math.sin(this.time * 6) * 0.15 * (this.currentManipAmplitude || 0.5);
    }

    ctx.translate(0, oscillation);
    ctx.rotate(rotation);

    const shaftGradient = ctx.createLinearGradient(-5, -needleLength, 5, 0);
    shaftGradient.addColorStop(0, '#A0A0A0');
    shaftGradient.addColorStop(0.5, '#E8E8E8');
    shaftGradient.addColorStop(1, '#C0C0C0');

    ctx.fillStyle = shaftGradient;
    ctx.strokeStyle = '#808080';
    ctx.lineWidth = 0.5;

    ctx.beginPath();
    ctx.roundRect(-1.5, -needleLength, 3, needleLength, 0.5);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#D4AF37';
    ctx.beginPath();
    ctx.roundRect(-4, -needleLength - 8, 8, 10, 2);
    ctx.fill();
    ctx.strokeStyle = '#8B6914';
    ctx.stroke();

    for (let i = 1; i <= Math.floor(currentDepth * 10); i++) {
      const markY = -i * 10;
      if (markY > -needleLength) {
        ctx.fillStyle = i % 5 === 0 ? '#FF4444' : '#CC8888';
        ctx.fillRect(-2, markY, 4, 0.5);
        if (i % 5 === 0) {
          ctx.fillStyle = '#FF6666';
          ctx.font = '6px Arial';
          ctx.textAlign = 'left';
          ctx.fillText(`${i}`, 3, markY + 2);
        }
      }
    }

    ctx.fillStyle = this.colors.needleTip;
    ctx.beginPath();
    ctx.moveTo(-1.5, 0);
    ctx.lineTo(0, 3 + currentDepth * 2);
    ctx.lineTo(1.5, 0);
    ctx.closePath();
    ctx.fill();

    const deqiColor = manipMethod === 'bu' ? '#27AE60' : manipMethod === 'xie' ? '#E74C3C' : '#00FFFF';
    ctx.shadowColor = deqiColor;
    ctx.shadowBlur = animState.deqiIntensity * 20;
    ctx.beginPath();
    ctx.arc(0, currentDepth * 2, 2 + animState.deqiIntensity * 3, 0, Math.PI * 2);
    ctx.fillStyle = deqiColor.replace(')', `,${animState.deqiIntensity})`).replace('rgb', 'rgba').replace('#', '');
    ctx.fillStyle = `rgba(0, 255, 255, ${animState.deqiIntensity})`;
    if (manipMethod === 'bu') ctx.fillStyle = `rgba(39, 174, 96, ${animState.deqiIntensity})`;
    if (manipMethod === 'xie') ctx.fillStyle = `rgba(231, 76, 60, ${animState.deqiIntensity})`;
    ctx.fill();

    ctx.restore();

    if (animState.deqiIntensity > 0.3) {
      const pColor = manipMethod === 'bu' ? '#27AE60' : manipMethod === 'xie' ? '#E74C3C' : '#FF6B6B';
      for (let i = 0; i < 2; i++) {
        this.particles.push({
          x: point.position.x + (Math.random() - 0.5) * 20,
          y: point.position.y + (Math.random() - 0.5) * 20,
          vx: (Math.random() - 0.5) * 3,
          vy: (Math.random() - 0.5) * 3,
          life: 1,
          maxLife: 1,
          size: 2 + Math.random() * 2,
          color: pColor,
        });
      }
    }
  }

  private drawTissueLayers(point: AcupuncturePoint, animState: AnimationState): void {
    if (!point.anatomyLayers || point.anatomyLayers.length === 0) return;

    const ctx = this.ctx;
    const { currentDepth } = animState;
    const totalDepth = point.depth.max;
    const scale = 80 / totalDepth;

    ctx.save();
    ctx.translate(point.position.x + 50, point.position.y);

    const ds = computeDepthStatus(currentDepth, point);
    const zoneKey = ds.depthZone;
    const zone = DEPTH_ZONES[zoneKey];

    ctx.fillStyle = '#1A120B';
    ctx.globalAlpha = 0.6;
    ctx.fillRect(-24, -totalDepth * scale - 20, 48, totalDepth * scale + 40);
    ctx.globalAlpha = 1;

    const safeY = -point.depth.safe * scale;
    ctx.fillStyle = 'rgba(39, 174, 96, 0.15)';
    ctx.fillRect(-22, safeY, 44, -safeY);

    const deepStartY = safeY;
    const maxY = -totalDepth * scale;
    ctx.fillStyle = 'rgba(243, 156, 18, 0.12)';
    ctx.fillRect(-22, maxY, 44, deepStartY - maxY);

    const dangerY = -point.depth.safe * 1.5 * scale;
    if (dangerY > maxY) {
      ctx.fillStyle = 'rgba(231, 76, 60, 0.12)';
      ctx.fillRect(-22, maxY, 44, dangerY - maxY);
    }

    for (let i = point.anatomyLayers.length - 1; i >= 0; i--) {
      const layer = point.anatomyLayers[i];
      const isPenetrated = currentDepth >= layer.depthFrom;
      const yTo = -layer.depthTo * scale;
      const height = (layer.depthTo - layer.depthFrom) * scale;

      ctx.fillStyle = isPenetrated ? layer.color : '#333333';
      ctx.globalAlpha = isPenetrated ? 0.8 : 0.4;
      ctx.fillRect(-20, yTo, 40, height);

      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 0.5;
      ctx.globalAlpha = isPenetrated ? 0.6 : 0.2;
      ctx.strokeRect(-20, yTo, 40, height);

      if (isPenetrated) {
        ctx.globalAlpha = 0.9;
        ctx.fillStyle = '#FFFFFF';
        ctx.font = '8px Arial';
        ctx.textAlign = 'left';
        ctx.fillText(layer.name, 25, yTo + height / 2 + 3);
      }
    }

    ctx.globalAlpha = 1;
    ctx.strokeStyle = zone?.color || '#FF0000';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-25, -currentDepth * scale);
    ctx.lineTo(25, -currentDepth * scale);
    ctx.stroke();

    ctx.fillStyle = zone?.color || '#FF0000';
    ctx.font = 'bold 10px "SimSun", serif';
    ctx.textAlign = 'left';
    ctx.fillText(`${(currentDepth * 10).toFixed(1)}mm`, 30, -currentDepth * scale + 3);

    if (zone) {
      ctx.fillStyle = zone.color;
      ctx.globalAlpha = 0.8;
      ctx.font = '9px "SimSun", serif';
      ctx.fillText(zone.tcmName, 30, -currentDepth * scale + 14);
      ctx.globalAlpha = 1;
    }

    ctx.strokeStyle = '#00FF00';
    ctx.lineWidth = 1;
    ctx.setLineDash([3, 3]);
    ctx.beginPath();
    ctx.moveTo(-25, safeY);
    ctx.lineTo(25, safeY);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = '#00FF00';
    ctx.font = '8px "SimSun", serif';
    ctx.fillText(`安全线 ${(point.depth.safe * 10).toFixed(1)}mm`, 30, safeY + 3);

    ctx.restore();
  }

  private updateAndDrawParticles(): void {
    const ctx = this.ctx;

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.x += p.vx;
      p.y += p.vy;
      p.life -= 0.02;

      if (p.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }

      ctx.globalAlpha = p.life;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * p.life, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.globalAlpha = 1;
  }

  getPointAtPosition(
    x: number,
    y: number,
    points: AcupuncturePoint[],
    options: RenderOptions
  ): AcupuncturePoint | null {
    const { zoom, panOffset } = options;
    const canvasX = (x - this.width / 2 - panOffset.x) / zoom + 250;
    const canvasY = (y - this.height / 2 - panOffset.y) / zoom + 400;

    for (const point of points) {
      const dx = canvasX - point.position.x;
      const dy = canvasY - point.position.y;
      const distance = Math.sqrt(dx * dx + dy * dy);
      if (distance < 15 / zoom) {
        return point;
      }
    }
    return null;
  }
}
